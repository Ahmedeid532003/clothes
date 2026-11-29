"""واجهات سندات دفع / قبض — مسحوبات وإيداعات المالك، الإيداع البنكي، تحصيل العملاء."""

from rest_framework import status
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from erp.permissions import HasPageAction, can_access_page
from erp.services import cash_vouchers as voucher_service
from erp.services import customer_collections as collection_service

_KIND_PAGE = {
    "owner_withdrawal": "owner-withdrawals",
    "owner_deposit": "owner-deposits",
    "bank_deposit": "bank-deposits",
}


class _KindMixin:
    permission_classes = [HasPageAction]
    required_action = "view"

    @property
    def required_page(self):
        kind = self.kwargs.get("kind")
        page = _KIND_PAGE.get(kind)
        if not page:
            raise ValidationError("نوع السند غير معروف.")
        return page


class CashVoucherMetaView(APIView):
    permission_classes = [HasPageAction]
    required_page = "owner-withdrawals"
    required_action = "view"

    def check_permissions(self, request):
        user = request.user
        if not user or not user.is_authenticated:
            self.permission_denied(request)
        if getattr(user, "is_owner", False):
            return
        if any(can_access_page(user, p) for p in _KIND_PAGE.values()):
            return
        self.permission_denied(request)

    def get(self, request):
        return Response(voucher_service.voucher_meta())


class CashVoucherListCreateView(_KindMixin, APIView):
    def get(self, request, kind):
        return Response(voucher_service.list_vouchers(kind=kind))

    def post(self, request, kind):
        self.required_action = "update"
        data = request.data.copy() if hasattr(request.data, "copy") else dict(request.data)
        data["kind"] = kind
        row = voucher_service.create_voucher(data=data, user=request.user)
        return Response(row, status=status.HTTP_201_CREATED)


class CashVoucherDetailView(_KindMixin, APIView):
    required_action = "update"

    def patch(self, request, kind, pk):
        return Response(voucher_service.update_voucher(pk, data=request.data))

    def delete(self, request, kind, pk):
        voucher_service.cancel_voucher(pk, user=request.user)
        return Response(status=status.HTTP_204_NO_CONTENT)


class _CollectionBase(APIView):
    permission_classes = [HasPageAction]
    required_action = "view"
    kind = "individual"

    def check_permissions(self, request):
        user = request.user
        if not user or not user.is_authenticated:
            self.permission_denied(request)
        if getattr(user, "is_owner", False):
            return
        pages = (
            ("customer-payments", "customer-installments", "installment-collection")
            if self.kind == "establishment"
            else ("customer-installments", "installment-collection")
        )
        if any(can_access_page(user, p) for p in pages):
            return
        self.permission_denied(request)

    def get(self, request):
        return Response(
            collection_service.list_collection_customers(
                kind=self.kind, q=request.query_params.get("q", "")
            )
        )

    def post(self, request):
        return Response(
            collection_service.collect_payments(
                customer_id=request.data.get("customer"),
                kind=self.kind,
                payments=request.data.get("payments") or [],
                user=request.user,
            ),
            status=status.HTTP_201_CREATED,
        )


class IndividualCollectionView(_CollectionBase):
    kind = "individual"


class EstablishmentCollectionView(_CollectionBase):
    kind = "establishment"
