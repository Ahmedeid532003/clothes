from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from erp.permissions import HasPurchaseModulePage
from erp.services import shipping as shipping_service


class ShippingCompanyListCreateView(APIView):
    permission_classes = [HasPurchaseModulePage]
    required_page = "purchase-invoices"
    required_action = "view"

    def get(self, request):
        active_only = request.query_params.get("active") in ("1", "true", "yes")
        return Response(shipping_service.list_shipping_companies(active_only=active_only))

    def post(self, request):
        self.required_action = "create"
        row = shipping_service.create_shipping_company(data=request.data)
        return Response(row, status=status.HTTP_201_CREATED)


class ShippingCompanyDetailView(APIView):
    permission_classes = [HasPurchaseModulePage]
    required_page = "purchase-invoices"
    required_action = "update"

    def patch(self, request, pk):
        row = shipping_service.update_shipping_company(pk, data=request.data)
        return Response(row)

    def delete(self, request, pk):
        shipping_service.archive_shipping_company(pk)
        return Response(status=status.HTTP_204_NO_CONTENT)
