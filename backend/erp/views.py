from erp.db import erp_alias
import logging

from django.conf import settings
from django.core.cache import cache

logger = logging.getLogger(__name__)
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.views import TokenRefreshView

from erp.branch_access import branches_for_user
from erp.models import Branch, Season, User, Warehouse
from erp.serializers import (
    BranchSerializer,
    LoginSerializer,
    ProfileUpdateSerializer,
    SeasonSerializer,
    TenantTokenRefreshSerializer,
    UserSerializer,
    WarehouseSerializer,
)
from erp.tokens import build_tokens_for_user
from saas.tenant_payload import tenant_api_payload
from tenancy.context import get_current_tenant


def _session_key(tenant_slug: str, user_id: str) -> str:
    return f"tenant:{tenant_slug}:session:{user_id}"


def _tenant_sessions_key(tenant_slug: str) -> str:
    return f"tenant:{tenant_slug}:active_user_ids"


_SESSION_TTL = 60 * 60 * 12


def _register_concurrent_session(tenant, user_id: str) -> bool:
    """
    Track distinct logged-in users per tenant against plan.max_concurrent_users.
    Returns False when the limit would be exceeded (caller should reject login).
    Re-login by the same user is always allowed.
    """
    limit = int(getattr(tenant.plan, "max_concurrent_users", 0) or 0)
    sessions_key = _tenant_sessions_key(tenant.slug)
    active_key = _session_key(tenant.slug, user_id)
    try:
        raw = cache.get(sessions_key) or []
        active_ids = [str(x) for x in raw] if isinstance(raw, (list, tuple)) else []
        if user_id not in active_ids:
            if limit > 0 and len(active_ids) >= limit:
                return False
            active_ids.append(user_id)
            cache.set(sessions_key, active_ids, timeout=_SESSION_TTL)
        cache.set(active_key, "1", timeout=_SESSION_TTL)
    except Exception:
        logger.warning(
            "Cache unavailable for tenant %s — login continues without session lock.",
            tenant.slug,
            exc_info=True,
        )
    return True


def _clear_concurrent_session(tenant_slug: str, user_id: str) -> None:
    try:
        cache.delete(_session_key(tenant_slug, user_id))
        sessions_key = _tenant_sessions_key(tenant_slug)
        raw = cache.get(sessions_key) or []
        if isinstance(raw, (list, tuple)):
            updated = [str(x) for x in raw if str(x) != user_id]
            if updated:
                cache.set(sessions_key, updated, timeout=_SESSION_TTL)
            else:
                cache.delete(sessions_key)
    except Exception:
        logger.warning(
            "Cache unavailable clearing session for tenant %s",
            tenant_slug,
            exc_info=True,
        )


class LoginView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        tenant = get_current_tenant()
        if not tenant:
            return Response(
                {"detail": "مطلوب تحديد المنشأة (X-Tenant-Slug)."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        username = serializer.validated_data["username"].lower()
        password = serializer.validated_data["password"]

        try:
            user = User.objects.using(erp_alias()).get(username=username, is_active=True)
        except User.DoesNotExist:
            return Response(
                {
                    "detail": "بيانات الدخول غير صحيحة. تأكد من كود المحل "
                    f"({tenant.slug}) واسم المستخدم وكلمة المرور."
                },
                status=status.HTTP_401_UNAUTHORIZED,
            )

        if not user.check_password(password):
            return Response(
                {
                    "detail": "بيانات الدخول غير صحيحة. تأكد من كود المحل "
                    f"({tenant.slug}) واسم المستخدم وكلمة المرور."
                },
                status=status.HTTP_401_UNAUTHORIZED,
            )

        if not _register_concurrent_session(tenant, str(user.pk)):
            return Response(
                {
                    "detail": "تم الوصول للحد الأقصى للمستخدمين المتزامنين. "
                    "يرجى إغلاق الجلسة على جهاز آخر أو ترقية الباقة."
                },
                status=status.HTTP_403_FORBIDDEN,
            )
        tokens = build_tokens_for_user(user, tenant.slug)
        user = (
            User.objects.using(erp_alias())
            .select_related("default_branch")
            .prefetch_related("allowed_branches")
            .get(pk=user.pk)
        )
        return Response(
            {
                **tokens,
                "user": UserSerializer(user, context={"request": request}).data,
                "tenant": tenant_api_payload(tenant),
            }
        )


class LogoutView(APIView):
    def post(self, request):
        tenant = get_current_tenant()
        if tenant and request.user.is_authenticated:
            _clear_concurrent_session(tenant.slug, str(request.user.pk))
        return Response({"detail": "تم تسجيل الخروج."})


class MeView(APIView):
    def get(self, request):
        tenant = get_current_tenant()
        user = (
            User.objects.using(erp_alias())
            .select_related("default_branch")
            .prefetch_related("allowed_branches")
            .get(pk=request.user.pk)
        )
        return Response(
            {
                "user": UserSerializer(user, context={"request": request}).data,
                "tenant": tenant_api_payload(tenant) if tenant else None,
            }
        )


class ProfileView(APIView):
    """الملف الشخصي للمستخدم الحالي."""

    def get(self, request):
        user = User.objects.using(erp_alias()).get(pk=request.user.pk)
        return Response(UserSerializer(user, context={"request": request}).data)

    def patch(self, request):
        user = User.objects.using(erp_alias()).get(pk=request.user.pk)
        if str(request.data.get("remove_avatar", "")).lower() in ("1", "true", "yes"):
            user.avatar = None
            user.save(using=erp_alias(), update_fields=["avatar", "updated_at"])

        serializer = ProfileUpdateSerializer(
            user,
            data=request.data,
            partial=True,
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)
        serializer.save(using=erp_alias())
        user.refresh_from_db()
        return Response(UserSerializer(user, context={"request": request}).data)


class TenantTokenRefreshView(TokenRefreshView):
    permission_classes = [AllowAny]
    serializer_class = TenantTokenRefreshSerializer


class BranchListView(APIView):
    def get(self, request):
        # Ensure main + «المركزى» exist for every tenant on first branch fetch.
        try:
            from erp.services.tenant_basics import ensure_main_branch_warehouse

            ensure_main_branch_warehouse()
        except Exception:
            logger.exception("ensure_main_branch_warehouse failed")
        qs = branches_for_user(request.user)
        return Response(
            BranchSerializer(qs, many=True, context={"request": request}).data
        )

    def post(self, request):
        """Create a sales branch (auto-creates linked POS warehouse)."""
        from django.utils.text import slugify
        from rest_framework import status as http_status
        from rest_framework.exceptions import ValidationError

        from erp.db import erp_alias
        from erp.permissions import can_perform_action
        from erp.services import branches as branch_service

        # Owners always; otherwise require company/settings-style update rights.
        is_owner = getattr(request.user, "is_owner", False)
        allowed = is_owner or can_perform_action(request.user, "company-profile", "update")
        if not allowed:
            return Response({"detail": "غير مصرح."}, status=http_status.HTTP_403_FORBIDDEN)

        name_ar = (request.data.get("name_ar") or request.data.get("name") or "").strip()
        name_en = (request.data.get("name_en") or "").strip()
        code_raw = (request.data.get("code") or "").strip()
        address = (request.data.get("address") or "").strip()
        if not name_ar:
            raise ValidationError({"name_ar": "اسم الفرع مطلوب."})

        code = slugify(code_raw or name_en or name_ar) or "branch"
        code = code[:50]
        alias = erp_alias()
        base = code
        n = 2
        while Branch.objects.using(alias).filter(code=code).exists():
            code = f"{base}-{n}"[:50]
            n += 1

        branch = Branch.objects.using(alias).create(
            code=code,
            name_ar=name_ar,
            name_en=name_en or name_ar,
            address=address,
            is_active=True,
        )
        branch_service.ensure_branch_sale_warehouse(branch)
        return Response(
            BranchSerializer(branch, context={"request": request}).data,
            status=http_status.HTTP_201_CREATED,
        )


class BranchDetailView(APIView):
    def _require_settings_access(self, request):
        from rest_framework import status as http_status

        from erp.permissions import can_perform_action

        is_owner = getattr(request.user, "is_owner", False)
        allowed = is_owner or can_perform_action(request.user, "company-profile", "update")
        if not allowed:
            return Response({"detail": "غير مصرح."}, status=http_status.HTTP_403_FORBIDDEN)
        return None

    def get(self, request, pk):
        from rest_framework import status as http_status

        try:
            branch = Branch.objects.using(erp_alias()).get(pk=pk, is_active=True)
        except Branch.DoesNotExist:
            return Response({"detail": "غير موجود."}, status=http_status.HTTP_404_NOT_FOUND)
        return Response(BranchSerializer(branch, context={"request": request}).data)

    def patch(self, request, pk):
        from rest_framework import status as http_status
        from rest_framework.exceptions import ValidationError

        denied = self._require_settings_access(request)
        if denied is not None:
            return denied
        try:
            branch = Branch.objects.using(erp_alias()).get(pk=pk, is_active=True)
        except Branch.DoesNotExist:
            return Response({"detail": "غير موجود."}, status=http_status.HTTP_404_NOT_FOUND)

        name_ar = request.data.get("name_ar")
        name_en = request.data.get("name_en")
        address = request.data.get("address")
        code_raw = request.data.get("code")
        if name_ar is not None:
            name_ar = str(name_ar).strip()
            if not name_ar:
                raise ValidationError({"name_ar": "اسم الفرع مطلوب."})
            branch.name_ar = name_ar
        if name_en is not None:
            branch.name_en = str(name_en).strip() or branch.name_ar
        if address is not None:
            branch.address = str(address).strip()
        if code_raw is not None:
            from django.utils.text import slugify

            code = slugify(str(code_raw).strip()) or branch.code
            code = code[:50]
            if (
                Branch.objects.using(erp_alias())
                .filter(code=code)
                .exclude(pk=branch.pk)
                .exists()
            ):
                raise ValidationError({"code": "كود الفرع مستخدم."})
            branch.code = code
        branch.save(using=erp_alias())
        return Response(BranchSerializer(branch, context={"request": request}).data)

    def delete(self, request, pk):
        """Soft-delete branch (is_active=False). Blocks deleting the last active branch."""
        from rest_framework import status as http_status
        from rest_framework.exceptions import ValidationError

        denied = self._require_settings_access(request)
        if denied is not None:
            return denied
        try:
            branch = Branch.objects.using(erp_alias()).get(pk=pk, is_active=True)
        except Branch.DoesNotExist:
            return Response({"detail": "غير موجود."}, status=http_status.HTTP_404_NOT_FOUND)

        active_count = Branch.objects.using(erp_alias()).filter(is_active=True).count()
        if active_count <= 1:
            raise ValidationError("لا يمكن حذف الفرع الوحيد النشط.")

        from erp.models import BranchWarehouse

        # Soft-delete linked sale-outlet warehouse so deleted branches don't leave orphan outlets.
        for link in (
            BranchWarehouse.objects.using(erp_alias())
            .filter(branch=branch)
            .select_related("warehouse")
        ):
            wh = link.warehouse
            if wh and wh.is_active:
                wh.is_active = False
                wh.save(using=erp_alias(), update_fields=["is_active", "updated_at"])

        branch.is_active = False
        branch.save(using=erp_alias(), update_fields=["is_active"])
        return Response(status=http_status.HTTP_204_NO_CONTENT)


class WarehouseListView(APIView):
    def get(self, request):
        qs = Warehouse.objects.using(erp_alias()).filter(is_active=True)
        return Response(WarehouseSerializer(qs, many=True).data)


class SeasonListView(APIView):
    def get(self, request):
        qs = Season.objects.using(erp_alias()).all()
        return Response(SeasonSerializer(qs, many=True).data)
