"""واجهات ملاك المنشأة."""

from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import status
from rest_framework.exceptions import ValidationError as DrfValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from erp.permissions import HasPageAction, can_access_page
from erp.services import establishment_owners as owners_service

_OWNER_PAGES = (
    "account-categories",
    "banks",
    "bank-accounts",
    "expense-types",
    "currencies",
    "expense-vouchers",
)


class _OwnersAccess(HasPageAction):
    """مالك النظام أو أي صلاحية حسابات شائعة."""

    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated:
            return False
        if getattr(user, "is_owner", False):
            return True
        return any(can_access_page(user, page) for page in _OWNER_PAGES)


class EstablishmentOwnerListCreateView(APIView):
    permission_classes = [_OwnersAccess]
    required_page = "banks"
    required_action = "view"

    def get(self, request):
        return Response(owners_service.list_owners())

    def post(self, request):
        self.required_action = "update"
        try:
            row = owners_service.create_owner(data=request.data)
        except (DrfValidationError, DjangoValidationError) as exc:
            detail = getattr(exc, "messages", None) or getattr(exc, "detail", None) or str(exc)
            return Response({"detail": detail}, status=400)
        return Response(row, status=status.HTTP_201_CREATED)


class EstablishmentOwnerDetailView(APIView):
    permission_classes = [_OwnersAccess]
    required_page = "banks"
    required_action = "update"

    def patch(self, request, pk):
        try:
            row = owners_service.update_owner(pk, data=request.data)
        except (DrfValidationError, DjangoValidationError) as exc:
            detail = getattr(exc, "messages", None) or getattr(exc, "detail", None) or str(exc)
            return Response({"detail": detail}, status=400)
        return Response(row)

    def delete(self, request, pk):
        try:
            owners_service.delete_owner(pk)
        except (DrfValidationError, DjangoValidationError) as exc:
            detail = getattr(exc, "messages", None) or getattr(exc, "detail", None) or str(exc)
            return Response({"detail": detail}, status=400)
        return Response(status=status.HTTP_204_NO_CONTENT)
