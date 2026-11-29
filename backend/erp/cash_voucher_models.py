"""سندات دفع / قبض — مسحوبات وإيداعات المالك والإيداع البنكي."""

from __future__ import annotations

import uuid

from django.db import models
from django.utils import timezone


class CashVoucher(models.Model):
    class Kind(models.TextChoices):
        OWNER_WITHDRAWAL = "owner_withdrawal", "مسحوبات مالك"
        OWNER_DEPOSIT = "owner_deposit", "إيداع من مالك"
        BANK_DEPOSIT = "bank_deposit", "إيداع بنكي"

    class Status(models.TextChoices):
        POSTED = "posted", "مرحّل"
        CANCELLED = "cancelled", "ملغى"

    class Channel(models.TextChoices):
        VAULT = "vault", "خزينة"
        BANK = "bank", "حساب بنكي"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    code = models.CharField(max_length=30, unique=True)
    kind = models.CharField(max_length=30, choices=Kind.choices, db_index=True)
    voucher_date = models.DateField(default=timezone.localdate)
    party_name = models.CharField(max_length=200, blank=True)
    amount = models.DecimalField(max_digits=14, decimal_places=2)
    channel = models.CharField(max_length=10, choices=Channel.choices, default=Channel.VAULT)
    treasury = models.ForeignKey(
        "Treasury",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="cash_vouchers",
    )
    bank_account = models.ForeignKey(
        "BankAccount",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="cash_vouchers",
    )
    is_wallet_transfer = models.BooleanField(default=False)
    wallet_name = models.CharField(max_length=120, blank=True)
    is_insta = models.BooleanField(default=False)
    insta_account = models.CharField(max_length=120, blank=True)
    notes = models.TextField(blank=True)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.POSTED)
    journal_entry = models.ForeignKey(
        "JournalEntry",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="cash_vouchers",
    )
    treasury_movement_id = models.UUIDField(null=True, blank=True)
    bank_movement_id = models.UUIDField(null=True, blank=True)
    created_by = models.ForeignKey(
        "User",
        on_delete=models.SET_NULL,
        null=True,
        related_name="cash_vouchers_created",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-voucher_date", "-created_at"]
        verbose_name = "سند دفع / قبض"
        verbose_name_plural = "سندات دفع / قبض"

    def __str__(self):
        return self.code
