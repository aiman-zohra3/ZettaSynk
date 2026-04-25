"""
Accounting API Endpoints — Direct Odoo Accounting Access
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Follows the exact same pattern as crm.py / sales.py / inventory.py / hr.py.

Route groups:
  /dashboard          — KPIs
  /invoices           — Customer invoices + credit notes  (account.move out_invoice / out_refund)
  /bills              — Vendor bills + credit notes       (account.move in_invoice  / in_refund)
  /payments           — Payments                          (account.payment)
  /payments/batch     — Batch payments                    (account.batch.payment)
  /bank/statements    — Bank statements                   (account.bank.statement)
  /bank/reconcile     — Bank reconciliation               (account.bank.statement.line)
  /journal-entries    — Manual journal entries            (account.move entry)
  /coa                — Chart of accounts                 (account.account)
  /taxes              — Taxes + tax groups                (account.tax)
  /fiscal-positions   — Fiscal positions                  (account.fiscal.position)
  /payment-terms      — Payment terms                     (account.payment.term)
  /analytic/plans     — Analytic plans                    (account.analytic.plan)
  /analytic/accounts  — Analytic accounts                 (account.analytic.account)
  /analytic/items     — Analytic lines                    (account.analytic.line)
  /assets             — Fixed assets                      (account.asset)
  /deferred           — Deferred revenue/expense          (account.deferred.*)
  /budgets            — Budgets                           (crossovered.budget)
  /currencies         — Currencies + rates                (res.currency)
  /reports/*          — P&L, BS, GL, TB, aged, tax, analytic, budget
  /followup           — Partner overdue / dunning         (account.followup.report)
"""

from datetime import date
from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel
from typing import Optional, List, Any, Dict
import logging

from app.services.odoo_service import get_odoo_service

router = APIRouter()
logger = logging.getLogger(__name__)

# ══════════════════════════════════════════════════════════════════════════════
# FIELD DEFINITIONS
# ══════════════════════════════════════════════════════════════════════════════

MOVE_FIELDS = [
    "name", "move_type", "state", "partner_id", "invoice_date",
    "invoice_date_due", "journal_id", "currency_id", "amount_untaxed",
    "amount_tax", "amount_total", "amount_residual", "ref",
    "payment_state", "narration", "create_date", "write_date",
    "invoice_user_id", "invoice_payment_term_id",
    "line_ids", "invoice_line_ids", "tax_totals",
]

MOVE_LINE_FIELDS = [
    "name", "account_id", "partner_id", "debit", "credit", "balance",
    "amount_currency", "currency_id", "quantity", "price_unit",
    "price_subtotal", "price_total", "tax_ids", "tax_line_id",
    "analytic_distribution", "move_id", "date", "ref",
    "reconciled", "full_reconcile_id",
]

PAYMENT_FIELDS = [
    "name", "payment_type", "partner_type", "partner_id", "amount",
    "currency_id", "date", "journal_id", "state", "memo",
    "move_id", "reconciled_invoice_ids", "reconciled_bill_ids",
    "is_reconciled", "is_matched", "create_date",
]

ACCOUNT_FIELDS = [
    "code", "name", "account_type", "currency_id", "reconcile",
    "deprecated", "group_id", "tag_ids", "company_id",
]

JOURNAL_FIELDS = [
    "name", "code", "type", "currency_id", "default_account_id",
    "company_id", "active", "sequence",
]

TAX_FIELDS = [
    "name", "type_tax_use", "amount_type", "amount", "active",
    "tax_group_id", "description", "price_include",
    "include_base_amount", "company_id",
]

ASSET_FIELDS = [
    "name", "state", "original_value", "book_value", "value_residual",
    "method", "method_number", "method_period", "date",
    "account_asset_id", "account_depreciation_id",
    "account_depreciation_expense_id", "journal_id",
    "depreciation_move_ids", "model_id", "company_id",
]

BANK_STMT_FIELDS = [
    "name", "date", "journal_id", "state", "balance_start",
    "balance_end_real", "balance_end", "currency_id", "line_ids", "company_id",
]

BANK_STMT_LINE_FIELDS = [
    "statement_id", "date", "payment_ref", "partner_id", "amount",
    "currency_id", "journal_id", "is_reconciled", "move_id",
    "transaction_type", "narration",
]

CURRENCY_FIELDS = [
    "name", "symbol", "full_name", "active", "rounding",
    "decimal_places", "position",
]

ANALYTIC_ACCOUNT_FIELDS = [
    "name", "code", "plan_id", "partner_id", "company_id",
    "active", "balance", "debit", "credit",
]

BUDGET_FIELDS = [
    "name", "date_from", "date_to", "state", "user_id",
    "crossovered_budget_line", "company_id",
]

BUDGET_LINE_FIELDS = [
    "crossovered_budget_id", "analytic_account_id", "general_budget_id",
    "date_from", "date_to", "planned_amount", "practical_amount",
    "theoritical_amount", "percentage",
]

FISCAL_POS_FIELDS = [
    "name", "active", "auto_apply", "country_id", "country_group_id",
    "tax_ids", "account_ids", "company_id",
]

PAYMENT_TERM_FIELDS = [
    "name", "active", "note", "line_ids", "company_id",
]


# ══════════════════════════════════════════════════════════════════════════════
# PYDANTIC REQUEST MODELS
# ══════════════════════════════════════════════════════════════════════════════

class InvoiceLineInput(BaseModel):
    name: str
    quantity: Optional[float] = 1
    price_unit: Optional[float] = 0
    account_id: Optional[int] = None
    tax_ids: Optional[List[int]] = []
    analytic_distribution: Optional[Dict[str, float]] = None


class InvoiceCreateRequest(BaseModel):
    move_type: Optional[str] = "out_invoice"   # out_invoice, in_invoice, out_refund, in_refund
    partner_id: Optional[int] = None
    partner_name: Optional[str] = None
    invoice_date: Optional[str] = None
    invoice_date_due: Optional[str] = None
    journal_id: Optional[int] = None
    currency_id: Optional[int] = None
    payment_term_id: Optional[int] = None
    ref: Optional[str] = None
    narration: Optional[str] = None
    lines: Optional[List[InvoiceLineInput]] = []


class InvoiceUpdateRequest(BaseModel):
    ref: Optional[str] = None
    invoice_date: Optional[str] = None
    invoice_date_due: Optional[str] = None
    payment_term_id: Optional[int] = None
    narration: Optional[str] = None


class RegisterPaymentRequest(BaseModel):
    payment_date: Optional[str] = None
    journal_id: Optional[int] = None
    journal_name: Optional[str] = None
    amount: Optional[float] = None
    memo: Optional[str] = None


class PaymentCreateRequest(BaseModel):
    payment_type: str                           # inbound or outbound
    partner_type: Optional[str] = "customer"    # customer or supplier
    partner_id: Optional[int] = None
    partner_name: Optional[str] = None
    amount: float
    currency_id: Optional[int] = None
    journal_id: Optional[int] = None
    journal_name: Optional[str] = None
    date: Optional[str] = None
    memo: Optional[str] = None


class JournalEntryLineInput(BaseModel):
    account_id: Optional[int] = None
    account_code: Optional[str] = None
    name: Optional[str] = ""
    debit: Optional[float] = 0
    credit: Optional[float] = 0
    partner_id: Optional[int] = None
    analytic_distribution: Optional[Dict[str, float]] = None


class JournalEntryCreateRequest(BaseModel):
    journal_id: Optional[int] = None
    journal_name: Optional[str] = None
    date: Optional[str] = None
    ref: Optional[str] = None
    lines: Optional[List[JournalEntryLineInput]] = []


class ReverseRequest(BaseModel):
    reason: Optional[str] = "Reversal"
    date: Optional[str] = None
    refund_method: Optional[str] = "refund"     # refund, cancel, modify


class AccountCreateRequest(BaseModel):
    code: str
    name: str
    account_type: str
    currency_id: Optional[int] = None
    group_id: Optional[int] = None
    tag_ids: Optional[List[int]] = []
    reconcile: Optional[bool] = False


class AccountUpdateRequest(BaseModel):
    name: Optional[str] = None
    account_type: Optional[str] = None
    currency_id: Optional[int] = None
    group_id: Optional[int] = None
    reconcile: Optional[bool] = None


class TaxCreateRequest(BaseModel):
    name: str
    type_tax_use: str = "sale"          # sale, purchase, none
    amount_type: Optional[str] = "percent"
    amount: float = 0
    price_include: Optional[bool] = False
    include_base_amount: Optional[bool] = False
    tax_group_id: Optional[int] = None
    description: Optional[str] = None


class TaxUpdateRequest(BaseModel):
    name: Optional[str] = None
    amount: Optional[float] = None
    active: Optional[bool] = None
    description: Optional[str] = None
    tax_group_id: Optional[int] = None


class FiscalPositionCreateRequest(BaseModel):
    name: str
    auto_apply: Optional[bool] = False
    country_id: Optional[int] = None
    country_group_id: Optional[int] = None


class FiscalPositionUpdateRequest(BaseModel):
    name: Optional[str] = None
    auto_apply: Optional[bool] = None
    country_id: Optional[int] = None


class PaymentTermCreateRequest(BaseModel):
    name: str
    note: Optional[str] = None


class PaymentTermUpdateRequest(BaseModel):
    name: Optional[str] = None
    note: Optional[str] = None


class AnalyticPlanCreateRequest(BaseModel):
    name: str
    code: Optional[str] = None
    parent_id: Optional[int] = None
    default_applicability: Optional[str] = "optional"


class AnalyticPlanUpdateRequest(BaseModel):
    name: Optional[str] = None
    code: Optional[str] = None
    default_applicability: Optional[str] = None


class AnalyticAccountCreateRequest(BaseModel):
    name: str
    code: Optional[str] = None
    plan_id: Optional[int] = None
    partner_id: Optional[int] = None


class AnalyticAccountUpdateRequest(BaseModel):
    name: Optional[str] = None
    code: Optional[str] = None
    plan_id: Optional[int] = None


class AssetCreateRequest(BaseModel):
    name: str
    original_value: float
    account_asset_id: Optional[int] = None
    account_depreciation_id: Optional[int] = None
    account_depreciation_expense_id: Optional[int] = None
    journal_id: Optional[int] = None
    asset_type: Optional[str] = "purchase"
    method: Optional[str] = "linear"
    method_number: Optional[int] = None
    method_period: Optional[int] = None
    date: Optional[str] = None
    model_id: Optional[int] = None


class AssetUpdateRequest(BaseModel):
    name: Optional[str] = None
    method: Optional[str] = None
    method_number: Optional[int] = None
    method_period: Optional[int] = None


class BudgetCreateRequest(BaseModel):
    name: str
    date_from: str
    date_to: str
    user_id: Optional[int] = None


class BudgetUpdateRequest(BaseModel):
    name: Optional[str] = None
    date_from: Optional[str] = None
    date_to: Optional[str] = None
    state: Optional[str] = None


class CurrencyUpdateRequest(BaseModel):
    active: Optional[bool] = None
    rounding: Optional[float] = None


class ReconcileRequest(BaseModel):
    statement_line_id: int
    move_line_ids: Optional[List[int]] = []


class FollowupSendRequest(BaseModel):
    partner_id: int
    options: Optional[Dict[str, Any]] = {}


# ══════════════════════════════════════════════════════════════════════════════
# HELPERS
# ══════════════════════════════════════════════════════════════════════════════

def _get_client():
    odoo = get_odoo_service()
    if not odoo or not odoo.client:
        raise HTTPException(status_code=503, detail="Odoo service not available")
    return odoo.client


def _resolve_partner(client, partner_name: str = None, partner_id: int = None) -> int:
    if partner_id:
        return partner_id
    if not partner_name:
        return None
    partners = client.search_read("res.partner", [("name", "ilike", partner_name)],
                                   fields=["id", "name"], limit=1)
    if not partners:
        raise HTTPException(status_code=404, detail=f"Partner '{partner_name}' not found")
    return partners[0]["id"]


def _resolve_journal(client, journal_name: str = None, journal_id: int = None,
                     journal_type: str = None) -> int:
    if journal_id:
        return journal_id
    domain = []
    if journal_name:
        domain.append(("name", "ilike", journal_name))
    if journal_type:
        domain.append(("type", "=", journal_type))
    journals = client.search_read("account.journal", domain,
                                   fields=["id", "name", "type"], limit=1)
    if not journals:
        raise HTTPException(status_code=404,
                            detail=f"Journal '{journal_name or journal_type}' not found")
    return journals[0]["id"]


# ══════════════════════════════════════════════════════════════════════════════
# DASHBOARD
# ══════════════════════════════════════════════════════════════════════════════

@router.get("/dashboard")
def get_dashboard():
    """
    Accounting KPI dashboard:
    - Outstanding receivables (unpaid customer invoices)
    - Outstanding payables (unpaid vendor bills)
    - Overdue invoices count + amount
    - Total revenue (posted invoices)
    - Payments this month
    - Draft documents count
    - Bank journal balances
    """
    try:
        client = _get_client()
        today = date.today().isoformat()
        first_of_month = date.today().replace(day=1).isoformat()

        # Revenue
        rev = client.search_read("account.move",
                                  [("move_type", "=", "out_invoice"), ("state", "=", "posted")],
                                  fields=["amount_total"], limit=2000)
        total_revenue = round(sum(r.get("amount_total", 0) for r in rev), 2)

        # Receivables
        ar = client.search_read("account.move",
                                 [("move_type", "=", "out_invoice"), ("state", "=", "posted"),
                                  ("payment_state", "in", ["not_paid", "partial"])],
                                 fields=["amount_residual"], limit=2000)
        total_receivables = round(sum(r.get("amount_residual", 0) for r in ar), 2)

        # Payables
        ap = client.search_read("account.move",
                                 [("move_type", "=", "in_invoice"), ("state", "=", "posted"),
                                  ("payment_state", "in", ["not_paid", "partial"])],
                                 fields=["amount_residual"], limit=2000)
        total_payables = round(sum(r.get("amount_residual", 0) for r in ap), 2)

        # Overdue
        overdue = client.search_read("account.move",
                                      [("move_type", "=", "out_invoice"), ("state", "=", "posted"),
                                       ("payment_state", "in", ["not_paid", "partial"]),
                                       ("invoice_date_due", "<", today)],
                                      fields=["amount_residual"], limit=500)
        overdue_count = len(overdue)
        overdue_amount = round(sum(r.get("amount_residual", 0) for r in overdue), 2)

        # Payments this month
        payments_month = client.search_read("account.payment",
                                             [("state", "=", "posted"), ("date", ">=", first_of_month)],
                                             fields=["amount"], limit=2000)
        payments_total = round(sum(p.get("amount", 0) for p in payments_month), 2)

        # Draft docs
        draft_count = client.search_count("account.move",
                                           [("move_type", "in", ["out_invoice", "in_invoice"]),
                                            ("state", "=", "draft")])
        total_invoices = client.search_count("account.move",
                                              [("move_type", "=", "out_invoice"), ("state", "=", "posted")])
        total_bills = client.search_count("account.move",
                                           [("move_type", "=", "in_invoice"), ("state", "=", "posted")])

        # Bank balances — get cash/bank journals
        bank_journals = client.search_read("account.journal",
                                            [("type", "in", ["bank", "cash"])],
                                            fields=["name", "code", "type",
                                                    "default_account_id", "currency_id"],
                                            limit=20)

        return {
            "success": True,
            "data": {
                "total_revenue": total_revenue,
                "total_outstanding_receivables": total_receivables,
                "total_outstanding_payables": total_payables,
                "overdue_invoices_count": overdue_count,
                "overdue_invoices_amount": overdue_amount,
                "payments_this_month": payments_total,
                "draft_documents_count": draft_count,
                "total_posted_invoices": total_invoices,
                "total_posted_bills": total_bills,
                "bank_journals": bank_journals,
            }
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Dashboard error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ══════════════════════════════════════════════════════════════════════════════
# INVOICES  (out_invoice / out_refund)
# ══════════════════════════════════════════════════════════════════════════════

@router.get("/invoices")
def get_invoices(
    move_type: Optional[str] = Query(None, description="out_invoice or out_refund"),
    state: Optional[str] = Query(None, description="draft, posted, cancel"),
    payment_state: Optional[str] = Query(None, description="not_paid, in_payment, paid, partial, reversed"),
    search: Optional[str] = Query(None, description="Search by partner, name, or ref"),
    date_from: Optional[str] = Query(None, description="YYYY-MM-DD"),
    date_to: Optional[str] = Query(None, description="YYYY-MM-DD"),
    overdue_only: bool = Query(False),
    offset: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
):
    """List customer invoices and credit notes"""
    try:
        client = _get_client()
        domain = [("move_type", "in", [move_type] if move_type else ["out_invoice", "out_refund"])]
        if state:
            domain.append(("state", "=", state))
        if payment_state:
            domain.append(("payment_state", "=", payment_state))
        if search:
            domain += ["|", "|",
                       ("name", "ilike", search),
                       ("partner_id.name", "ilike", search),
                       ("ref", "ilike", search)]
        if date_from:
            domain.append(("invoice_date", ">=", date_from))
        if date_to:
            domain.append(("invoice_date", "<=", date_to))
        if overdue_only:
            today = date.today().isoformat()
            domain += [("payment_state", "in", ["not_paid", "partial"]),
                       ("invoice_date_due", "<", today),
                       ("state", "=", "posted")]

        records = client.search_read("account.move", domain,
                                      fields=MOVE_FIELDS, limit=limit, offset=offset,
                                      order="invoice_date desc, id desc")
        total = client.search_count("account.move", domain)
        return {"success": True, "data": records, "total": total,
                "offset": offset, "limit": limit}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching invoices: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/invoices/{invoice_id}")
def get_invoice(invoice_id: int):
    """Get a single invoice with its lines"""
    try:
        client = _get_client()
        record = client.search_read("account.move", [("id", "=", invoice_id)],
                                     fields=MOVE_FIELDS, limit=1)
        if not record:
            raise HTTPException(status_code=404, detail=f"Invoice {invoice_id} not found")
        record = record[0]
        # Fetch lines
        line_ids = record.get("invoice_line_ids", [])
        if line_ids:
            record["lines"] = client.search_read("account.move.line",
                                                  [("id", "in", line_ids)],
                                                  fields=MOVE_LINE_FIELDS)
        return {"success": True, "data": record}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching invoice {invoice_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/invoices")
def create_invoice(req: InvoiceCreateRequest):
    """Create a new customer invoice (draft)"""
    try:
        client = _get_client()
        move_type = req.move_type or "out_invoice"
        vals = {"move_type": move_type}

        partner_id = _resolve_partner(client, req.partner_name, req.partner_id)
        if partner_id:
            vals["partner_id"] = partner_id
        for f in ["invoice_date", "invoice_date_due", "ref", "narration", "currency_id"]:
            v = getattr(req, f, None)
            if v is not None:
                vals[f] = v
        if req.journal_id:
            vals["journal_id"] = req.journal_id
        if req.payment_term_id:
            vals["invoice_payment_term_id"] = req.payment_term_id

        line_cmds = []
        for line in (req.lines or []):
            lv = {"name": line.name,
                   "quantity": line.quantity or 1,
                   "price_unit": line.price_unit or 0}
            if line.account_id:
                lv["account_id"] = line.account_id
            if line.tax_ids:
                lv["tax_ids"] = [(6, 0, line.tax_ids)]
            if line.analytic_distribution:
                lv["analytic_distribution"] = line.analytic_distribution
            line_cmds.append((0, 0, lv))
        if line_cmds:
            vals["invoice_line_ids"] = line_cmds

        new_id = client.create_record("account.move", vals)
        created = client.search_read("account.move", [("id", "=", new_id)],
                                      fields=MOVE_FIELDS, limit=1)
        return {"success": True, "move_id": new_id,
                "data": created[0] if created else {"id": new_id},
                "message": f"Invoice created (ID: {new_id}). Use /invoices/{new_id}/post to confirm."}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error creating invoice: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/invoices/{invoice_id}")
def update_invoice(invoice_id: int, req: InvoiceUpdateRequest):
    """Update a draft invoice"""
    try:
        client = _get_client()
        move = client.search_read("account.move", [("id", "=", invoice_id)],
                                   fields=["state", "name"], limit=1)
        if not move:
            raise HTTPException(status_code=404, detail=f"Invoice {invoice_id} not found")
        if move[0]["state"] != "draft":
            raise HTTPException(status_code=400, detail="Only draft invoices can be updated. Reset to draft first.")

        vals = {k: v for k, v in req.model_dump().items() if v is not None}
        if "payment_term_id" in vals:
            vals["invoice_payment_term_id"] = vals.pop("payment_term_id")
        if not vals:
            raise HTTPException(status_code=400, detail="No fields to update")

        client.write_record("account.move", [invoice_id], vals)
        updated = client.search_read("account.move", [("id", "=", invoice_id)],
                                      fields=MOVE_FIELDS, limit=1)
        return {"success": True, "data": updated[0] if updated else {"id": invoice_id}}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error updating invoice {invoice_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/invoices/{invoice_id}/post")
def post_invoice(invoice_id: int):
    """Confirm/post a draft invoice"""
    try:
        client = _get_client()
        move = client.search_read("account.move", [("id", "=", invoice_id)],
                                   fields=["state", "name"], limit=1)
        if not move:
            raise HTTPException(status_code=404, detail=f"Invoice {invoice_id} not found")
        if move[0]["state"] != "draft":
            raise HTTPException(status_code=400, detail=f"Invoice is already {move[0]['state']}")

        client._execute("account.move", "action_post", [invoice_id])
        posted = client.search_read("account.move", [("id", "=", invoice_id)],
                                     fields=["name", "state", "payment_state",
                                             "amount_total", "move_type"], limit=1)
        rec = posted[0] if posted else {}
        return {"success": True, "message": f"Invoice '{rec.get('name')}' posted",
                "data": rec}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error posting invoice {invoice_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/invoices/{invoice_id}/pay")
def pay_invoice(invoice_id: int, req: RegisterPaymentRequest):
    """Register a payment for a posted invoice"""
    try:
        client = _get_client()
        move = client.search_read("account.move", [("id", "=", invoice_id)],
                                   fields=["name", "move_type", "state", "amount_residual",
                                           "partner_id", "currency_id"], limit=1)
        if not move:
            raise HTTPException(status_code=404, detail=f"Invoice {invoice_id} not found")
        move = move[0]
        if move["state"] != "posted":
            raise HTTPException(status_code=400,
                                detail=f"Invoice must be posted to register payment. State: {move['state']}")

        journal_id = _resolve_journal(client, req.journal_name, req.journal_id)
        if not journal_id:
            banks = client.search_read("account.journal",
                                        [("type", "in", ["bank", "cash"])],
                                        fields=["id"], limit=1)
            if not banks:
                raise HTTPException(status_code=400, detail="No bank/cash journal found")
            journal_id = banks[0]["id"]

        payment_date = req.payment_date or date.today().isoformat()
        amount = req.amount or move.get("amount_residual", 0)
        memo = req.memo or move.get("name", "")

        try:
            wizard_id = client.create_record("account.payment.register", {
                "payment_date": payment_date,
                "journal_id": journal_id,
                "amount": amount,
                "communication": memo,
                "line_ids": [(6, 0, [])],
            })
            client._execute("account.payment.register", "action_create_payments", [wizard_id])
        except Exception as wiz_err:
            logger.warning(f"Wizard failed: {wiz_err}, using direct payment")
            move_type = move.get("move_type", "out_invoice")
            payment_type = "inbound" if move_type in ["out_invoice", "out_refund"] else "outbound"
            partner_type = "customer" if move_type in ["out_invoice", "out_refund"] else "supplier"
            partner_id = (move["partner_id"][0] if isinstance(move["partner_id"], list)
                          else move.get("partner_id"))
            pay_id = client.create_record("account.payment", {
                "payment_type": payment_type, "partner_type": partner_type,
                "partner_id": partner_id, "amount": amount,
                "date": payment_date, "journal_id": journal_id, "memo": memo,
            })
            client._execute("account.payment", "action_post", [pay_id])

        updated = client.search_read("account.move", [("id", "=", invoice_id)],
                                      fields=["name", "payment_state", "amount_residual"], limit=1)
        rec = updated[0] if updated else {}
        return {"success": True, "message": f"Payment registered for '{move['name']}'",
                "data": {"payment_state": rec.get("payment_state"),
                         "amount_paid": amount,
                         "amount_residual": rec.get("amount_residual")}}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error registering payment for invoice {invoice_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/invoices/{invoice_id}/cancel")
def cancel_invoice(invoice_id: int):
    """Cancel a draft invoice"""
    try:
        client = _get_client()
        move = client.search_read("account.move", [("id", "=", invoice_id)],
                                   fields=["name", "state"], limit=1)
        if not move:
            raise HTTPException(status_code=404, detail=f"Invoice {invoice_id} not found")
        if move[0]["state"] == "posted":
            raise HTTPException(status_code=400,
                                detail="Cannot cancel a posted invoice. Use /reverse to create a credit note.")
        client._execute("account.move", "button_cancel", [invoice_id])
        return {"success": True, "message": f"Invoice '{move[0]['name']}' cancelled"}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error cancelling invoice {invoice_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/invoices/{invoice_id}/reverse")
def reverse_invoice(invoice_id: int, req: ReverseRequest):
    """Create a credit note / reversal for a posted invoice"""
    try:
        client = _get_client()
        move = client.search_read("account.move", [("id", "=", invoice_id)],
                                   fields=["name", "state"], limit=1)
        if not move:
            raise HTTPException(status_code=404, detail=f"Invoice {invoice_id} not found")
        if move[0]["state"] != "posted":
            raise HTTPException(status_code=400, detail="Only posted invoices can be reversed")

        reversal_date = req.date or date.today().isoformat()
        try:
            wizard_id = client.create_record("account.move.reversal", {
                "move_ids": [(6, 0, [invoice_id])],
                "date": reversal_date,
                "reason": req.reason,
                "refund_method": req.refund_method,
            })
            client._execute("account.move.reversal", "reverse_moves", [wizard_id])
        except Exception as e:
            client._execute("account.move", "_reverse_moves", [invoice_id], {
                "default_values_list": [{"date": reversal_date, "ref": req.reason}],
                "cancel": (req.refund_method == "cancel"),
            })

        updated = client.search_read("account.move", [("id", "=", invoice_id)],
                                      fields=["name", "state", "reversal_move_id"], limit=1)
        rec = updated[0] if updated else {}
        return {"success": True, "message": f"Reversal created for '{move[0]['name']}'",
                "data": rec}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error reversing invoice {invoice_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/invoices/{invoice_id}/reset")
def reset_invoice_to_draft(invoice_id: int):
    """Reset a posted invoice to draft"""
    try:
        client = _get_client()
        client._execute("account.move", "button_draft", [invoice_id])
        updated = client.search_read("account.move", [("id", "=", invoice_id)],
                                      fields=["name", "state"], limit=1)
        rec = updated[0] if updated else {}
        return {"success": True, "message": f"Invoice '{rec.get('name')}' reset to draft",
                "data": rec}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error resetting invoice {invoice_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ══════════════════════════════════════════════════════════════════════════════
# BILLS  (in_invoice / in_refund) — same pattern, different move_type defaults
# ══════════════════════════════════════════════════════════════════════════════

@router.get("/bills")
def get_bills(
    move_type: Optional[str] = Query(None, description="in_invoice or in_refund"),
    state: Optional[str] = Query(None),
    payment_state: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
    overdue_only: bool = Query(False),
    offset: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
):
    """List vendor bills and credit notes"""
    try:
        client = _get_client()
        domain = [("move_type", "in", [move_type] if move_type else ["in_invoice", "in_refund"])]
        if state:
            domain.append(("state", "=", state))
        if payment_state:
            domain.append(("payment_state", "=", payment_state))
        if search:
            domain += ["|", "|",
                       ("name", "ilike", search),
                       ("partner_id.name", "ilike", search),
                       ("ref", "ilike", search)]
        if date_from:
            domain.append(("invoice_date", ">=", date_from))
        if date_to:
            domain.append(("invoice_date", "<=", date_to))
        if overdue_only:
            today = date.today().isoformat()
            domain += [("payment_state", "in", ["not_paid", "partial"]),
                       ("invoice_date_due", "<", today),
                       ("state", "=", "posted")]

        records = client.search_read("account.move", domain,
                                      fields=MOVE_FIELDS, limit=limit, offset=offset,
                                      order="invoice_date desc, id desc")
        total = client.search_count("account.move", domain)
        return {"success": True, "data": records, "total": total,
                "offset": offset, "limit": limit}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching bills: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/bills/{bill_id}")
def get_bill(bill_id: int):
    """Get a single vendor bill with lines"""
    try:
        client = _get_client()
        record = client.search_read("account.move", [("id", "=", bill_id)],
                                     fields=MOVE_FIELDS, limit=1)
        if not record:
            raise HTTPException(status_code=404, detail=f"Bill {bill_id} not found")
        record = record[0]
        line_ids = record.get("invoice_line_ids", [])
        if line_ids:
            record["lines"] = client.search_read("account.move.line",
                                                  [("id", "in", line_ids)],
                                                  fields=MOVE_LINE_FIELDS)
        return {"success": True, "data": record}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching bill {bill_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/bills")
def create_bill(req: InvoiceCreateRequest):
    """Create a new vendor bill (draft)"""
    req.move_type = req.move_type or "in_invoice"
    return create_invoice(req)


@router.put("/bills/{bill_id}")
def update_bill(bill_id: int, req: InvoiceUpdateRequest):
    """Update a draft vendor bill"""
    return update_invoice(bill_id, req)


@router.post("/bills/{bill_id}/post")
def post_bill(bill_id: int):
    """Confirm/post a draft vendor bill"""
    return post_invoice(bill_id)


@router.post("/bills/{bill_id}/pay")
def pay_bill(bill_id: int, req: RegisterPaymentRequest):
    """Register a payment for a posted vendor bill"""
    return pay_invoice(bill_id, req)


@router.post("/bills/{bill_id}/cancel")
def cancel_bill(bill_id: int):
    """Cancel a draft vendor bill"""
    return cancel_invoice(bill_id)


@router.post("/bills/{bill_id}/reverse")
def reverse_bill(bill_id: int, req: ReverseRequest):
    """Create a vendor credit note for a posted bill"""
    return reverse_invoice(bill_id, req)


@router.post("/bills/{bill_id}/reset")
def reset_bill_to_draft(bill_id: int):
    """Reset a posted vendor bill to draft"""
    return reset_invoice_to_draft(bill_id)


# ══════════════════════════════════════════════════════════════════════════════
# PAYMENTS  (account.payment)
# ══════════════════════════════════════════════════════════════════════════════

@router.get("/payments")
def get_payments(
    payment_type: Optional[str] = Query(None, description="inbound or outbound"),
    state: Optional[str] = Query(None, description="draft, posted, reconciled, cancelled"),
    journal: Optional[str] = Query(None, description="Journal name e.g. Bank, Cash"),
    search: Optional[str] = Query(None),
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
    offset: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
):
    """List payments"""
    try:
        client = _get_client()
        domain = []
        if payment_type:
            domain.append(("payment_type", "=", payment_type))
        if state:
            domain.append(("state", "=", state))
        if journal:
            domain.append(("journal_id.name", "ilike", journal))
        if search:
            domain += ["|", ("partner_id.name", "ilike", search),
                       ("name", "ilike", search)]
        if date_from:
            domain.append(("date", ">=", date_from))
        if date_to:
            domain.append(("date", "<=", date_to))

        records = client.search_read("account.payment", domain,
                                      fields=PAYMENT_FIELDS, limit=limit, offset=offset,
                                      order="date desc, id desc")
        total = client.search_count("account.payment", domain)
        return {"success": True, "data": records, "total": total,
                "offset": offset, "limit": limit}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching payments: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/payments")
def create_payment(req: PaymentCreateRequest):
    """Create a standalone payment"""
    try:
        client = _get_client()
        vals = {"payment_type": req.payment_type,
                "partner_type": req.partner_type or "customer",
                "amount": req.amount,
                "date": req.date or date.today().isoformat()}
        partner_id = _resolve_partner(client, req.partner_name, req.partner_id)
        if partner_id:
            vals["partner_id"] = partner_id
        journal_id = _resolve_journal(client, req.journal_name, req.journal_id)
        if journal_id:
            vals["journal_id"] = journal_id
        if req.currency_id:
            vals["currency_id"] = req.currency_id
        if req.memo:
            vals["memo"] = req.memo

        new_id = client.create_record("account.payment", vals)
        client._execute("account.payment", "action_post", [new_id])
        created = client.search_read("account.payment", [("id", "=", new_id)],
                                      fields=PAYMENT_FIELDS, limit=1)
        return {"success": True, "payment_id": new_id,
                "data": created[0] if created else {"id": new_id},
                "message": f"Payment created and posted (ID: {new_id})"}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error creating payment: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ── BATCH PAYMENTS ────────────────────────────────────────────────────────────

@router.get("/payments/batch")
def get_batch_payments(
    state: Optional[str] = Query(None, description="draft, sent, or reconciled"),
    offset: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
):
    """List batch payments (account.batch.payment)"""
    try:
        client = _get_client()
        domain = []
        if state:
            domain.append(("state", "=", state))
        try:
            records = client.search_read("account.batch.payment", domain,
                                          fields=["name", "state", "journal_id", "date",
                                                  "payment_method_id", "payment_ids",
                                                  "amount", "currency_id"],
                                          limit=limit, offset=offset, order="date desc")
            total = client.search_count("account.batch.payment", domain)
            return {"success": True, "data": records, "total": total,
                    "offset": offset, "limit": limit}
        except Exception:
            return {"success": True, "data": [], "total": 0,
                    "note": "account.batch.payment module not installed"}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching batch payments: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ══════════════════════════════════════════════════════════════════════════════
# BANK STATEMENTS + RECONCILIATION
# ══════════════════════════════════════════════════════════════════════════════

@router.get("/bank/statements")
def get_bank_statements(
    journal: Optional[str] = Query(None),
    state: Optional[str] = Query(None, description="open or posted"),
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
    reconciled: Optional[bool] = Query(None, description="Filter lines by reconciliation status"),
    offset: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
):
    """List bank statement lines (account.bank.statement.line)"""
    try:
        client = _get_client()
        domain = []
        if journal:
            domain.append(("journal_id.name", "ilike", journal))
        if reconciled is not None:
            domain.append(("is_reconciled", "=", reconciled))
        if date_from:
            domain.append(("date", ">=", date_from))
        if date_to:
            domain.append(("date", "<=", date_to))

        records = client.search_read("account.bank.statement.line", domain,
                                      fields=BANK_STMT_LINE_FIELDS,
                                      limit=limit, offset=offset, order="date desc")
        total = client.search_count("account.bank.statement.line", domain)
        return {"success": True, "data": records, "total": total,
                "offset": offset, "limit": limit}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching bank statements: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/bank/reconcile")
def reconcile_bank_line(req: ReconcileRequest):
    """Reconcile a bank statement line with move lines"""
    try:
        client = _get_client()
        try:
            client._execute("account.bank.statement.line", "reconcile",
                             [req.statement_line_id],
                             {"lines_vals_list": [{"id": mid} for mid in req.move_line_ids]})
        except Exception:
            client._execute("account.bank.statement.line", "process_reconciliation",
                             [req.statement_line_id],
                             {"counterpart_aml_dicts": [
                                 {"move_line": mid, "credit": 0, "debit": 0, "name": "/"}
                                 for mid in req.move_line_ids
                             ]})
        updated = client.search_read("account.bank.statement.line",
                                      [("id", "=", req.statement_line_id)],
                                      fields=["payment_ref", "amount", "is_reconciled", "move_id"],
                                      limit=1)
        rec = updated[0] if updated else {}
        return {"success": True, "message": "Bank line reconciled",
                "data": {"is_reconciled": rec.get("is_reconciled"),
                         "statement_line_id": req.statement_line_id}}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error reconciling bank line: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ══════════════════════════════════════════════════════════════════════════════
# JOURNAL ENTRIES  (account.move, move_type=entry)
# ══════════════════════════════════════════════════════════════════════════════

@router.get("/journal-entries")
def get_journal_entries(
    state: Optional[str] = Query(None, description="draft or posted"),
    journal: Optional[str] = Query(None, description="Journal name"),
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    offset: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
):
    """List manual journal entries"""
    try:
        client = _get_client()
        domain = [("move_type", "=", "entry")]
        if state:
            domain.append(("state", "=", state))
        if journal:
            domain.append(("journal_id.name", "ilike", journal))
        if date_from:
            domain.append(("date", ">=", date_from))
        if date_to:
            domain.append(("date", "<=", date_to))
        if search:
            domain += ["|", ("name", "ilike", search), ("ref", "ilike", search)]

        records = client.search_read("account.move", domain,
                                      fields=MOVE_FIELDS, limit=limit, offset=offset,
                                      order="date desc, id desc")
        total = client.search_count("account.move", domain)
        return {"success": True, "data": records, "total": total,
                "offset": offset, "limit": limit}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching journal entries: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/journal-entries/{entry_id}")
def get_journal_entry(entry_id: int):
    """Get a single journal entry with lines"""
    try:
        client = _get_client()
        record = client.search_read("account.move", [("id", "=", entry_id)],
                                     fields=MOVE_FIELDS, limit=1)
        if not record:
            raise HTTPException(status_code=404, detail=f"Journal entry {entry_id} not found")
        record = record[0]
        line_ids = record.get("line_ids", [])
        if line_ids:
            record["lines"] = client.search_read("account.move.line",
                                                  [("id", "in", line_ids)],
                                                  fields=MOVE_LINE_FIELDS)
        return {"success": True, "data": record}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching journal entry {entry_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/journal-entries")
def create_journal_entry(req: JournalEntryCreateRequest):
    """Create a manual journal entry (draft)"""
    try:
        client = _get_client()
        journal_id = _resolve_journal(client, req.journal_name, req.journal_id,
                                       journal_type="general")
        vals = {"move_type": "entry",
                "journal_id": journal_id,
                "date": req.date or date.today().isoformat(),
                "ref": req.ref or ""}

        line_cmds = []
        for line in (req.lines or []):
            account_id = line.account_id
            if not account_id and line.account_code:
                accts = client.search_read("account.account",
                                            [("code", "=", line.account_code)],
                                            fields=["id"], limit=1)
                if not accts:
                    raise HTTPException(status_code=404,
                                        detail=f"Account code '{line.account_code}' not found")
                account_id = accts[0]["id"]
            if not account_id:
                raise HTTPException(status_code=400,
                                    detail="Each line must have account_id or account_code")
            lv = {"account_id": account_id, "name": line.name or "",
                   "debit": line.debit or 0, "credit": line.credit or 0}
            if line.partner_id:
                lv["partner_id"] = line.partner_id
            if line.analytic_distribution:
                lv["analytic_distribution"] = line.analytic_distribution
            line_cmds.append((0, 0, lv))
        if line_cmds:
            vals["line_ids"] = line_cmds

        new_id = client.create_record("account.move", vals)
        created = client.search_read("account.move", [("id", "=", new_id)],
                                      fields=MOVE_FIELDS, limit=1)
        return {"success": True, "move_id": new_id,
                "data": created[0] if created else {"id": new_id},
                "message": f"Journal entry created (ID: {new_id}). Use /journal-entries/{new_id}/post to post."}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error creating journal entry: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/journal-entries/{entry_id}")
def update_journal_entry(entry_id: int, req: InvoiceUpdateRequest):
    """Update a draft journal entry"""
    return update_invoice(entry_id, req)


@router.post("/journal-entries/{entry_id}/post")
def post_journal_entry(entry_id: int):
    """Post a draft journal entry"""
    return post_invoice(entry_id)


@router.post("/journal-entries/{entry_id}/reverse")
def reverse_journal_entry(entry_id: int, req: ReverseRequest):
    """Reverse a posted journal entry"""
    return reverse_invoice(entry_id, req)


# ══════════════════════════════════════════════════════════════════════════════
# CHART OF ACCOUNTS  (account.account)
# ══════════════════════════════════════════════════════════════════════════════

@router.get("/coa")
def get_chart_of_accounts(
    search: Optional[str] = Query(None, description="Search by name or code"),
    account_type: Optional[str] = Query(None, description="e.g. asset_current, income, expense"),
    group_id: Optional[int] = Query(None),
    active: Optional[bool] = Query(True),
    offset: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
):
    """Get Chart of Accounts"""
    try:
        client = _get_client()
        domain = []
        if search:
            domain += ["|", ("name", "ilike", search), ("code", "ilike", search)]
        if account_type:
            domain.append(("account_type", "=", account_type))
        if group_id:
            domain.append(("group_id", "=", group_id))
        if active is not None:
            domain.append(("deprecated", "=", not active))

        records = client.search_read("account.account", domain,
                                      fields=ACCOUNT_FIELDS, limit=limit, offset=offset,
                                      order="code asc")
        total = client.search_count("account.account", domain)
        return {"success": True, "data": records, "total": total,
                "offset": offset, "limit": limit}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching CoA: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/coa")
def create_account(req: AccountCreateRequest):
    """Create a new GL account"""
    try:
        client = _get_client()
        vals = {"code": req.code, "name": req.name, "account_type": req.account_type}
        if req.currency_id:
            vals["currency_id"] = req.currency_id
        if req.group_id:
            vals["group_id"] = req.group_id
        if req.tag_ids:
            vals["tag_ids"] = [(6, 0, req.tag_ids)]
        if req.reconcile is not None:
            vals["reconcile"] = req.reconcile

        new_id = client.create_record("account.account", vals)
        created = client.search_read("account.account", [("id", "=", new_id)],
                                      fields=ACCOUNT_FIELDS, limit=1)
        return {"success": True, "account_id": new_id,
                "data": created[0] if created else {"id": new_id}}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error creating account: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/coa/{account_id}")
def update_account(account_id: int, req: AccountUpdateRequest):
    """Update a GL account"""
    try:
        client = _get_client()
        vals = {k: v for k, v in req.model_dump().items() if v is not None}
        if not vals:
            raise HTTPException(status_code=400, detail="No fields to update")
        client.write_record("account.account", [account_id], vals)
        updated = client.search_read("account.account", [("id", "=", account_id)],
                                      fields=ACCOUNT_FIELDS, limit=1)
        return {"success": True, "data": updated[0] if updated else {"id": account_id}}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error updating account {account_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ══════════════════════════════════════════════════════════════════════════════
# TAXES  (account.tax)
# ══════════════════════════════════════════════════════════════════════════════

@router.get("/taxes")
def get_taxes(
    type_tax_use: Optional[str] = Query(None, description="sale, purchase, or none"),
    search: Optional[str] = Query(None),
    active: Optional[bool] = Query(True),
    include_groups: bool = Query(False),
    offset: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
):
    """List taxes and optionally tax groups"""
    try:
        client = _get_client()
        domain = []
        if type_tax_use:
            domain.append(("type_tax_use", "=", type_tax_use))
        if search:
            domain.append(("name", "ilike", search))
        if active is not None:
            domain.append(("active", "=", active))

        records = client.search_read("account.tax", domain,
                                      fields=TAX_FIELDS, limit=limit, offset=offset,
                                      order="name asc")
        total = client.search_count("account.tax", domain)
        result = {"success": True, "data": records, "total": total,
                  "offset": offset, "limit": limit}
        if include_groups:
            groups = client.search_read("account.tax.group", [],
                                         fields=["name", "sequence",
                                                 "tax_payable_account_id",
                                                 "tax_receivable_account_id"],
                                         limit=50, order="sequence asc")
            result["tax_groups"] = groups
        return result
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching taxes: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/taxes")
def create_tax(req: TaxCreateRequest):
    """Create a new tax"""
    try:
        client = _get_client()
        vals = {"name": req.name, "type_tax_use": req.type_tax_use,
                "amount_type": req.amount_type or "percent", "amount": req.amount}
        for f in ["price_include", "include_base_amount", "tax_group_id", "description"]:
            v = getattr(req, f, None)
            if v is not None:
                vals[f] = v
        new_id = client.create_record("account.tax", vals)
        created = client.search_read("account.tax", [("id", "=", new_id)],
                                      fields=TAX_FIELDS, limit=1)
        return {"success": True, "tax_id": new_id,
                "data": created[0] if created else {"id": new_id}}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error creating tax: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/taxes/{tax_id}")
def update_tax(tax_id: int, req: TaxUpdateRequest):
    """Update an existing tax"""
    try:
        client = _get_client()
        vals = {k: v for k, v in req.model_dump().items() if v is not None}
        if not vals:
            raise HTTPException(status_code=400, detail="No fields to update")
        client.write_record("account.tax", [tax_id], vals)
        updated = client.search_read("account.tax", [("id", "=", tax_id)],
                                      fields=TAX_FIELDS, limit=1)
        return {"success": True, "data": updated[0] if updated else {"id": tax_id}}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error updating tax {tax_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ══════════════════════════════════════════════════════════════════════════════
# FISCAL POSITIONS
# ══════════════════════════════════════════════════════════════════════════════

@router.get("/fiscal-positions")
def get_fiscal_positions(
    search: Optional[str] = Query(None),
    offset: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
):
    """List fiscal positions"""
    try:
        client = _get_client()
        domain = []
        if search:
            domain.append(("name", "ilike", search))
        records = client.search_read("account.fiscal.position", domain,
                                      fields=FISCAL_POS_FIELDS, limit=limit, offset=offset,
                                      order="name asc")
        total = client.search_count("account.fiscal.position", domain)
        return {"success": True, "data": records, "total": total,
                "offset": offset, "limit": limit}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/fiscal-positions")
def create_fiscal_position(req: FiscalPositionCreateRequest):
    """Create a fiscal position"""
    try:
        client = _get_client()
        vals = {"name": req.name}
        for f in ["auto_apply", "country_id", "country_group_id"]:
            v = getattr(req, f, None)
            if v is not None:
                vals[f] = v
        new_id = client.create_record("account.fiscal.position", vals)
        created = client.search_read("account.fiscal.position", [("id", "=", new_id)],
                                      fields=FISCAL_POS_FIELDS, limit=1)
        return {"success": True, "id": new_id,
                "data": created[0] if created else {"id": new_id}}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/fiscal-positions/{fp_id}")
def update_fiscal_position(fp_id: int, req: FiscalPositionUpdateRequest):
    """Update a fiscal position"""
    try:
        client = _get_client()
        vals = {k: v for k, v in req.model_dump().items() if v is not None}
        if not vals:
            raise HTTPException(status_code=400, detail="No fields to update")
        client.write_record("account.fiscal.position", [fp_id], vals)
        updated = client.search_read("account.fiscal.position", [("id", "=", fp_id)],
                                      fields=FISCAL_POS_FIELDS, limit=1)
        return {"success": True, "data": updated[0] if updated else {"id": fp_id}}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ══════════════════════════════════════════════════════════════════════════════
# PAYMENT TERMS
# ══════════════════════════════════════════════════════════════════════════════

@router.get("/payment-terms")
def get_payment_terms(
    search: Optional[str] = Query(None),
    offset: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
):
    """List payment terms"""
    try:
        client = _get_client()
        domain = []
        if search:
            domain.append(("name", "ilike", search))
        records = client.search_read("account.payment.term", domain,
                                      fields=PAYMENT_TERM_FIELDS, limit=limit, offset=offset,
                                      order="name asc")
        total = client.search_count("account.payment.term", domain)
        return {"success": True, "data": records, "total": total}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/payment-terms")
def create_payment_term(req: PaymentTermCreateRequest):
    """Create a payment term"""
    try:
        client = _get_client()
        vals = {"name": req.name}
        if req.note:
            vals["note"] = req.note
        new_id = client.create_record("account.payment.term", vals)
        created = client.search_read("account.payment.term", [("id", "=", new_id)],
                                      fields=PAYMENT_TERM_FIELDS, limit=1)
        return {"success": True, "id": new_id,
                "data": created[0] if created else {"id": new_id}}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/payment-terms/{term_id}")
def update_payment_term(term_id: int, req: PaymentTermUpdateRequest):
    """Update a payment term"""
    try:
        client = _get_client()
        vals = {k: v for k, v in req.model_dump().items() if v is not None}
        if not vals:
            raise HTTPException(status_code=400, detail="No fields to update")
        client.write_record("account.payment.term", [term_id], vals)
        updated = client.search_read("account.payment.term", [("id", "=", term_id)],
                                      fields=PAYMENT_TERM_FIELDS, limit=1)
        return {"success": True, "data": updated[0] if updated else {"id": term_id}}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ══════════════════════════════════════════════════════════════════════════════
# ANALYTIC — PLANS / ACCOUNTS / ITEMS
# ══════════════════════════════════════════════════════════════════════════════

@router.get("/analytic/plans")
def get_analytic_plans(
    search: Optional[str] = Query(None),
    offset: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
):
    """List analytic plans (account.analytic.plan)"""
    try:
        client = _get_client()
        domain = []
        if search:
            domain.append(("name", "ilike", search))
        try:
            records = client.search_read("account.analytic.plan", domain,
                                          fields=["name", "code", "parent_id", "color",
                                                  "default_applicability", "company_id"],
                                          limit=limit, offset=offset, order="name asc")
            total = client.search_count("account.analytic.plan", domain)
            return {"success": True, "data": records, "total": total}
        except Exception:
            return {"success": True, "data": [],
                    "note": "account.analytic.plan not installed"}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/analytic/plans")
def create_analytic_plan(req: AnalyticPlanCreateRequest):
    """Create an analytic plan"""
    try:
        client = _get_client()
        vals = {"name": req.name}
        for f in ["code", "parent_id", "default_applicability"]:
            v = getattr(req, f, None)
            if v is not None:
                vals[f] = v
        try:
            new_id = client.create_record("account.analytic.plan", vals)
            created = client.search_read("account.analytic.plan", [("id", "=", new_id)],
                                          fields=["name", "code", "parent_id"], limit=1)
            return {"success": True, "id": new_id,
                    "data": created[0] if created else {"id": new_id}}
        except Exception as e:
            raise HTTPException(status_code=400,
                                detail=f"account.analytic.plan error: {e}")
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/analytic/plans/{plan_id}")
def update_analytic_plan(plan_id: int, req: AnalyticPlanUpdateRequest):
    """Update an analytic plan"""
    try:
        client = _get_client()
        vals = {k: v for k, v in req.model_dump().items() if v is not None}
        if not vals:
            raise HTTPException(status_code=400, detail="No fields to update")
        client.write_record("account.analytic.plan", [plan_id], vals)
        updated = client.search_read("account.analytic.plan", [("id", "=", plan_id)],
                                      fields=["name", "code", "parent_id"], limit=1)
        return {"success": True, "data": updated[0] if updated else {"id": plan_id}}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/analytic/accounts")
def get_analytic_accounts(
    plan_id: Optional[int] = Query(None, description="Filter by analytic plan ID"),
    search: Optional[str] = Query(None),
    offset: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
):
    """List analytic accounts"""
    try:
        client = _get_client()
        domain = []
        if search:
            domain += ["|", ("name", "ilike", search), ("code", "ilike", search)]
        if plan_id:
            domain.append(("plan_id", "=", plan_id))
        try:
            records = client.search_read("account.analytic.account", domain,
                                          fields=ANALYTIC_ACCOUNT_FIELDS,
                                          limit=limit, offset=offset, order="name asc")
            total = client.search_count("account.analytic.account", domain)
            return {"success": True, "data": records, "total": total}
        except Exception:
            return {"success": True, "data": [],
                    "note": "account.analytic.account not installed"}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/analytic/accounts")
def create_analytic_account(req: AnalyticAccountCreateRequest):
    """Create an analytic account"""
    try:
        client = _get_client()
        vals = {"name": req.name}
        for f in ["code", "plan_id", "partner_id"]:
            v = getattr(req, f, None)
            if v is not None:
                vals[f] = v
        new_id = client.create_record("account.analytic.account", vals)
        created = client.search_read("account.analytic.account", [("id", "=", new_id)],
                                      fields=ANALYTIC_ACCOUNT_FIELDS, limit=1)
        return {"success": True, "id": new_id,
                "data": created[0] if created else {"id": new_id}}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/analytic/accounts/{account_id}")
def update_analytic_account(account_id: int, req: AnalyticAccountUpdateRequest):
    """Update an analytic account"""
    try:
        client = _get_client()
        vals = {k: v for k, v in req.model_dump().items() if v is not None}
        if not vals:
            raise HTTPException(status_code=400, detail="No fields to update")
        client.write_record("account.analytic.account", [account_id], vals)
        updated = client.search_read("account.analytic.account", [("id", "=", account_id)],
                                      fields=ANALYTIC_ACCOUNT_FIELDS, limit=1)
        return {"success": True, "data": updated[0] if updated else {"id": account_id}}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/analytic/items")
def get_analytic_items(
    account_id: Optional[int] = Query(None, description="Filter by analytic account ID"),
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    offset: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
):
    """List analytic lines / items"""
    try:
        client = _get_client()
        domain = []
        if account_id:
            domain.append(("account_id", "=", account_id))
        if date_from:
            domain.append(("date", ">=", date_from))
        if date_to:
            domain.append(("date", "<=", date_to))
        if search:
            domain.append(("name", "ilike", search))
        try:
            records = client.search_read("account.analytic.line", domain,
                                          fields=["name", "date", "account_id", "partner_id",
                                                  "amount", "unit_amount", "company_id"],
                                          limit=limit, offset=offset, order="date desc")
            total = client.search_count("account.analytic.line", domain)
            return {"success": True, "data": records, "total": total}
        except Exception:
            return {"success": True, "data": [],
                    "note": "account.analytic.line not installed"}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ══════════════════════════════════════════════════════════════════════════════
# FIXED ASSETS  (account.asset)
# ══════════════════════════════════════════════════════════════════════════════

@router.get("/assets")
def get_assets(
    state: Optional[str] = Query(None, description="draft, open, paused, close, cancelled"),
    search: Optional[str] = Query(None),
    offset: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
):
    """List fixed assets"""
    try:
        client = _get_client()
        domain = []
        if state:
            domain.append(("state", "=", state))
        if search:
            domain.append(("name", "ilike", search))
        records = client.search_read("account.asset", domain,
                                      fields=ASSET_FIELDS, limit=limit, offset=offset,
                                      order="date desc")
        total = client.search_count("account.asset", domain)
        return {"success": True, "data": records, "total": total,
                "offset": offset, "limit": limit}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/assets/{asset_id}")
def get_asset(asset_id: int):
    """Get a single asset with depreciation schedule"""
    try:
        client = _get_client()
        record = client.search_read("account.asset", [("id", "=", asset_id)],
                                     fields=ASSET_FIELDS, limit=1)
        if not record:
            raise HTTPException(status_code=404, detail=f"Asset {asset_id} not found")
        record = record[0]
        # Fetch depreciation entries
        depr_ids = record.get("depreciation_move_ids", [])
        if depr_ids:
            record["depreciation_entries"] = client.search_read(
                "account.move", [("id", "in", depr_ids)],
                fields=["name", "date", "state", "amount_total"])
        return {"success": True, "data": record}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/assets")
def create_asset(req: AssetCreateRequest):
    """Create a fixed asset"""
    try:
        client = _get_client()
        vals = {"name": req.name, "original_value": req.original_value,
                "asset_type": req.asset_type or "purchase",
                "method": req.method or "linear",
                "date": req.date or date.today().isoformat()}
        for f in ["account_asset_id", "account_depreciation_id",
                  "account_depreciation_expense_id", "journal_id",
                  "method_number", "method_period", "model_id"]:
            v = getattr(req, f, None)
            if v is not None:
                vals[f] = v
        new_id = client.create_record("account.asset", vals)
        created = client.search_read("account.asset", [("id", "=", new_id)],
                                      fields=ASSET_FIELDS, limit=1)
        return {"success": True, "asset_id": new_id,
                "data": created[0] if created else {"id": new_id},
                "message": f"Asset created. Use /assets/{new_id}/depreciate to compute depreciation."}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/assets/{asset_id}")
def update_asset(asset_id: int, req: AssetUpdateRequest):
    """Update a draft asset"""
    try:
        client = _get_client()
        vals = {k: v for k, v in req.model_dump().items() if v is not None}
        if not vals:
            raise HTTPException(status_code=400, detail="No fields to update")
        client.write_record("account.asset", [asset_id], vals)
        updated = client.search_read("account.asset", [("id", "=", asset_id)],
                                      fields=ASSET_FIELDS, limit=1)
        return {"success": True, "data": updated[0] if updated else {"id": asset_id}}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/assets/{asset_id}/depreciate")
def compute_asset_depreciation(asset_id: int):
    """Compute depreciation board for an asset"""
    try:
        client = _get_client()
        asset = client.search_read("account.asset", [("id", "=", asset_id)],
                                    fields=["name", "state"], limit=1)
        if not asset:
            raise HTTPException(status_code=404, detail=f"Asset {asset_id} not found")
        client._execute("account.asset", "compute_depreciation_board", [asset_id])
        updated = client.search_read("account.asset", [("id", "=", asset_id)],
                                      fields=ASSET_FIELDS, limit=1)
        rec = updated[0] if updated else {}
        return {"success": True,
                "message": f"Depreciation board computed for '{asset[0]['name']}'",
                "depreciation_entries": len(rec.get("depreciation_move_ids", [])),
                "data": rec}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ══════════════════════════════════════════════════════════════════════════════
# DEFERRED REVENUE / EXPENSES
# ══════════════════════════════════════════════════════════════════════════════

@router.get("/deferred")
def get_deferred(
    deferred_type: Optional[str] = Query("revenue", description="revenue or expense"),
    state: Optional[str] = Query(None),
    offset: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
):
    """List deferred revenue or deferred expenses"""
    try:
        client = _get_client()
        model = ("account.deferred.revenue" if deferred_type == "revenue"
                 else "account.deferred.expense")
        domain = []
        if state:
            domain.append(("state", "=", state))
        try:
            records = client.search_read(model, domain,
                                          fields=["name", "state", "date_start", "date_end",
                                                  "amount_total", "move_ids", "account_id",
                                                  "journal_id", "company_id"],
                                          limit=limit, offset=offset, order="date_start desc")
            total = client.search_count(model, domain)
            return {"success": True, "data": records, "total": total,
                    "deferred_type": deferred_type}
        except Exception:
            return {"success": True, "data": [], "total": 0,
                    "note": f"{model} module may not be installed"}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ══════════════════════════════════════════════════════════════════════════════
# BUDGETS  (crossovered.budget)
# ══════════════════════════════════════════════════════════════════════════════

@router.get("/budgets")
def get_budgets(
    state: Optional[str] = Query(None, description="draft, confirm, validate, done, cancel"),
    offset: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
):
    """List budgets"""
    try:
        client = _get_client()
        domain = []
        if state:
            domain.append(("state", "=", state))
        try:
            records = client.search_read("crossovered.budget", domain,
                                          fields=BUDGET_FIELDS, limit=limit, offset=offset,
                                          order="date_from desc")
            total = client.search_count("crossovered.budget", domain)
            return {"success": True, "data": records, "total": total}
        except Exception:
            return {"success": True, "data": [], "total": 0,
                    "note": "Budget module not installed"}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/budgets")
def create_budget(req: BudgetCreateRequest):
    """Create a new budget"""
    try:
        client = _get_client()
        vals = {"name": req.name, "date_from": req.date_from, "date_to": req.date_to}
        if req.user_id:
            vals["user_id"] = req.user_id
        try:
            new_id = client.create_record("crossovered.budget", vals)
            created = client.search_read("crossovered.budget", [("id", "=", new_id)],
                                          fields=BUDGET_FIELDS, limit=1)
            return {"success": True, "budget_id": new_id,
                    "data": created[0] if created else {"id": new_id}}
        except Exception as e:
            raise HTTPException(status_code=400,
                                detail=f"Budget module error: {e}")
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/budgets/{budget_id}")
def update_budget(budget_id: int, req: BudgetUpdateRequest):
    """Update a budget"""
    try:
        client = _get_client()
        vals = {k: v for k, v in req.model_dump().items() if v is not None}
        if not vals:
            raise HTTPException(status_code=400, detail="No fields to update")
        client.write_record("crossovered.budget", [budget_id], vals)
        updated = client.search_read("crossovered.budget", [("id", "=", budget_id)],
                                      fields=BUDGET_FIELDS, limit=1)
        return {"success": True, "data": updated[0] if updated else {"id": budget_id}}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ══════════════════════════════════════════════════════════════════════════════
# CURRENCIES  (res.currency + res.currency.rate)
# ══════════════════════════════════════════════════════════════════════════════

@router.get("/currencies")
def get_currencies(
    active_only: bool = Query(True),
    include_rates: bool = Query(False),
    currency_code: Optional[str] = Query(None),
    offset: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
):
    """List currencies and optionally exchange rates"""
    try:
        client = _get_client()
        domain = []
        if active_only:
            domain.append(("active", "=", True))
        if currency_code:
            domain.append(("name", "=", currency_code.upper()))
        records = client.search_read("res.currency", domain,
                                      fields=CURRENCY_FIELDS, limit=limit, offset=offset,
                                      order="name asc")
        total = client.search_count("res.currency", domain)
        result = {"success": True, "data": records, "total": total}
        if include_rates and records:
            cids = [r["id"] for r in records]
            rates = client.search_read("res.currency.rate",
                                        [("currency_id", "in", cids)],
                                        fields=["currency_id", "name", "rate", "company_id"],
                                        limit=500, order="name desc")
            rate_map = {}
            for rate in rates:
                cid = rate["currency_id"][0] if isinstance(rate["currency_id"], list) else rate["currency_id"]
                if cid not in rate_map:
                    rate_map[cid] = rate
            for c in records:
                c["latest_rate"] = rate_map.get(c["id"])
            result["data"] = records
        return result
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/currencies/{currency_id}")
def update_currency(currency_id: int, req: CurrencyUpdateRequest):
    """Activate/deactivate a currency or update rounding"""
    try:
        client = _get_client()
        vals = {k: v for k, v in req.model_dump().items() if v is not None}
        if not vals:
            raise HTTPException(status_code=400, detail="No fields to update")
        client.write_record("res.currency", [currency_id], vals)
        updated = client.search_read("res.currency", [("id", "=", currency_id)],
                                      fields=CURRENCY_FIELDS, limit=1)
        return {"success": True, "data": updated[0] if updated else {"id": currency_id}}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ══════════════════════════════════════════════════════════════════════════════
# REPORTS — all reports use account.move direct queries (Odoo 17+ account.report
# uses option objects; we fall back to direct model aggregation for portability)
# ══════════════════════════════════════════════════════════════════════════════

@router.get("/reports/pl")
def report_profit_loss(
    date_from: Optional[str] = Query(None, description="YYYY-MM-DD"),
    date_to: Optional[str] = Query(None, description="YYYY-MM-DD"),
):
    """Profit & Loss — income vs expense summary"""
    try:
        client = _get_client()
        today = date.today().isoformat()
        df = date_from or date.today().replace(month=1, day=1).isoformat()
        dt = date_to or today

        income_types = ["income", "income_other"]
        expense_types = ["expense", "expense_depreciation", "expense_direct_cost"]

        def _sum_lines(account_types):
            domain = [
                ("move_id.state", "=", "posted"),
                ("move_id.move_type", "in", ["out_invoice", "out_refund",
                                              "in_invoice", "in_refund", "entry"]),
                ("account_id.account_type", "in", account_types),
                ("date", ">=", df), ("date", "<=", dt),
            ]
            lines = client.search_read("account.move.line", domain,
                                        fields=["balance", "account_id", "name"], limit=5000)
            by_account = {}
            for l in lines:
                aid = l["account_id"][1] if isinstance(l["account_id"], list) else str(l.get("account_id"))
                by_account.setdefault(aid, 0)
                by_account[aid] += l.get("balance", 0)
            return by_account, round(sum(by_account.values()), 2)

        income_by_acct, total_income = _sum_lines(income_types)
        expense_by_acct, total_expense = _sum_lines(expense_types)
        net_profit = round(total_income - abs(total_expense), 2)

        return {
            "success": True,
            "report": "profit_loss",
            "date_from": df, "date_to": dt,
            "data": {
                "total_income": round(abs(total_income), 2),
                "total_expense": round(abs(total_expense), 2),
                "net_profit": net_profit,
                "income_by_account": income_by_acct,
                "expense_by_account": expense_by_acct,
            }
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/reports/bs")
def report_balance_sheet(
    date_to: Optional[str] = Query(None, description="As-of date YYYY-MM-DD"),
):
    """Balance Sheet — assets, liabilities, equity as of date"""
    try:
        client = _get_client()
        dt = date_to or date.today().isoformat()

        asset_types = ["asset_receivable", "asset_cash", "asset_current",
                       "asset_non_current", "asset_prepayments", "asset_fixed"]
        liability_types = ["liability_payable", "liability_credit_card",
                           "liability_current", "liability_non_current"]
        equity_types = ["equity", "equity_unaffected"]

        def _sum_types(account_types):
            domain = [
                ("move_id.state", "=", "posted"),
                ("account_id.account_type", "in", account_types),
                ("date", "<=", dt),
            ]
            lines = client.search_read("account.move.line", domain,
                                        fields=["balance"], limit=10000)
            return round(sum(l.get("balance", 0) for l in lines), 2)

        total_assets = _sum_types(asset_types)
        total_liabilities = _sum_types(liability_types)
        total_equity = _sum_types(equity_types)

        return {
            "success": True,
            "report": "balance_sheet",
            "date_to": dt,
            "data": {
                "total_assets": abs(total_assets),
                "total_liabilities": abs(total_liabilities),
                "total_equity": abs(total_equity),
                "check": round(abs(total_assets) - abs(total_liabilities) - abs(total_equity), 2),
            }
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/reports/gl")
def report_general_ledger(
    account_id: Optional[int] = Query(None, description="Filter by GL account ID"),
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
    offset: int = Query(0, ge=0),
    limit: int = Query(200, ge=1, le=1000),
):
    """General Ledger — all posted move lines"""
    try:
        client = _get_client()
        domain = [("move_id.state", "=", "posted")]
        if account_id:
            domain.append(("account_id", "=", account_id))
        if date_from:
            domain.append(("date", ">=", date_from))
        if date_to:
            domain.append(("date", "<=", date_to))

        records = client.search_read("account.move.line", domain,
                                      fields=["date", "name", "ref", "move_id",
                                              "account_id", "partner_id",
                                              "debit", "credit", "balance",
                                              "currency_id", "amount_currency"],
                                      limit=limit, offset=offset,
                                      order="date asc, id asc")
        total = client.search_count("account.move.line", domain)
        total_debit = round(sum(r.get("debit", 0) for r in records), 2)
        total_credit = round(sum(r.get("credit", 0) for r in records), 2)
        return {"success": True, "report": "general_ledger",
                "data": records, "total": total,
                "total_debit": total_debit, "total_credit": total_credit,
                "offset": offset, "limit": limit}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/reports/tb")
def report_trial_balance(
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
):
    """Trial Balance — debit/credit/balance per account"""
    try:
        client = _get_client()
        domain = [("move_id.state", "=", "posted")]
        if date_from:
            domain.append(("date", ">=", date_from))
        if date_to:
            domain.append(("date", "<=", date_to))

        lines = client.search_read("account.move.line", domain,
                                    fields=["account_id", "debit", "credit", "balance"],
                                    limit=10000)
        by_account: dict = {}
        for l in lines:
            aid = l["account_id"][0] if isinstance(l["account_id"], list) else l["account_id"]
            aname = l["account_id"][1] if isinstance(l["account_id"], list) else str(aid)
            if aid not in by_account:
                by_account[aid] = {"account_id": aid, "account_name": aname,
                                    "debit": 0, "credit": 0, "balance": 0}
            by_account[aid]["debit"] = round(by_account[aid]["debit"] + l.get("debit", 0), 2)
            by_account[aid]["credit"] = round(by_account[aid]["credit"] + l.get("credit", 0), 2)
            by_account[aid]["balance"] = round(by_account[aid]["balance"] + l.get("balance", 0), 2)

        rows = sorted(by_account.values(), key=lambda x: x["account_name"])
        total_debit = round(sum(r["debit"] for r in rows), 2)
        total_credit = round(sum(r["credit"] for r in rows), 2)
        return {"success": True, "report": "trial_balance",
                "data": rows, "count": len(rows),
                "total_debit": total_debit, "total_credit": total_credit}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/reports/partner-ledger")
def report_partner_ledger(
    partner_id: Optional[int] = Query(None, description="Filter by partner"),
    account_type: Optional[str] = Query(None, description="asset_receivable or liability_payable"),
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
    offset: int = Query(0, ge=0),
    limit: int = Query(200, ge=1, le=1000),
):
    """Partner Ledger"""
    try:
        client = _get_client()
        domain = [("move_id.state", "=", "posted"),
                  ("account_id.account_type", "in",
                   [account_type] if account_type else ["asset_receivable", "liability_payable"])]
        if partner_id:
            domain.append(("partner_id", "=", partner_id))
        if date_from:
            domain.append(("date", ">=", date_from))
        if date_to:
            domain.append(("date", "<=", date_to))

        records = client.search_read("account.move.line", domain,
                                      fields=["date", "name", "ref", "move_id", "account_id",
                                              "partner_id", "debit", "credit", "balance",
                                              "reconciled", "amount_currency", "currency_id"],
                                      limit=limit, offset=offset, order="partner_id asc, date asc")
        total = client.search_count("account.move.line", domain)
        return {"success": True, "report": "partner_ledger",
                "data": records, "total": total,
                "offset": offset, "limit": limit}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/reports/aged-receivable")
def report_aged_receivable(
    partner_id: Optional[int] = Query(None),
):
    """Aged Receivable — unpaid customer invoices by age bucket"""
    try:
        client = _get_client()
        today = date.today()
        domain = [("move_type", "=", "out_invoice"), ("state", "=", "posted"),
                  ("payment_state", "in", ["not_paid", "partial"])]
        if partner_id:
            domain.append(("partner_id", "=", partner_id))
        invoices = client.search_read("account.move", domain,
                                       fields=["name", "partner_id", "invoice_date_due",
                                               "amount_residual", "currency_id"],
                                       limit=2000)

        buckets = {"current": 0, "0_30": 0, "31_60": 0, "61_90": 0, "over_90": 0}
        rows = []
        for inv in invoices:
            due_str = inv.get("invoice_date_due")
            residual = inv.get("amount_residual", 0)
            if due_str:
                from datetime import datetime
                due_date = datetime.strptime(due_str, "%Y-%m-%d").date()
                days_overdue = (today - due_date).days
                if days_overdue <= 0:
                    bucket = "current"
                elif days_overdue <= 30:
                    bucket = "0_30"
                elif days_overdue <= 60:
                    bucket = "31_60"
                elif days_overdue <= 90:
                    bucket = "61_90"
                else:
                    bucket = "over_90"
            else:
                bucket = "current"
            buckets[bucket] = round(buckets[bucket] + residual, 2)
            inv["age_bucket"] = bucket
            inv["days_overdue"] = max(0, (today - (due_date if due_str else today)).days)
            rows.append(inv)

        return {"success": True, "report": "aged_receivable",
                "summary": buckets, "data": rows,
                "total_outstanding": round(sum(i.get("amount_residual", 0) for i in rows), 2)}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/reports/aged-payable")
def report_aged_payable(
    partner_id: Optional[int] = Query(None),
):
    """Aged Payable — unpaid vendor bills by age bucket"""
    try:
        client = _get_client()
        today = date.today()
        domain = [("move_type", "=", "in_invoice"), ("state", "=", "posted"),
                  ("payment_state", "in", ["not_paid", "partial"])]
        if partner_id:
            domain.append(("partner_id", "=", partner_id))
        bills = client.search_read("account.move", domain,
                                    fields=["name", "partner_id", "invoice_date_due",
                                            "amount_residual", "currency_id"],
                                    limit=2000)
        buckets = {"current": 0, "0_30": 0, "31_60": 0, "61_90": 0, "over_90": 0}
        rows = []
        for bill in bills:
            due_str = bill.get("invoice_date_due")
            residual = bill.get("amount_residual", 0)
            if due_str:
                from datetime import datetime
                due_date = datetime.strptime(due_str, "%Y-%m-%d").date()
                days_overdue = (today - due_date).days
                if days_overdue <= 0:
                    bucket = "current"
                elif days_overdue <= 30:
                    bucket = "0_30"
                elif days_overdue <= 60:
                    bucket = "31_60"
                elif days_overdue <= 90:
                    bucket = "61_90"
                else:
                    bucket = "over_90"
            else:
                bucket = "current"
            buckets[bucket] = round(buckets[bucket] + residual, 2)
            bill["age_bucket"] = bucket
            rows.append(bill)

        return {"success": True, "report": "aged_payable",
                "summary": buckets, "data": rows,
                "total_outstanding": round(sum(b.get("amount_residual", 0) for b in rows), 2)}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/reports/tax-report")
def report_tax(
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
):
    """Tax Report — tax amounts collected/paid per tax"""
    try:
        client = _get_client()
        df = date_from or date.today().replace(month=1, day=1).isoformat()
        dt = date_to or date.today().isoformat()

        # Tax lines on posted moves
        domain = [("move_id.state", "=", "posted"),
                  ("tax_line_id", "!=", False),
                  ("date", ">=", df), ("date", "<=", dt)]
        lines = client.search_read("account.move.line", domain,
                                    fields=["tax_line_id", "move_id", "debit", "credit",
                                            "balance", "account_id", "date"],
                                    limit=5000)
        by_tax: dict = {}
        for l in lines:
            tid = l["tax_line_id"][0] if isinstance(l["tax_line_id"], list) else l["tax_line_id"]
            tname = l["tax_line_id"][1] if isinstance(l["tax_line_id"], list) else str(tid)
            if tid not in by_tax:
                by_tax[tid] = {"tax_id": tid, "tax_name": tname,
                                "tax_base": 0, "tax_amount": 0}
            by_tax[tid]["tax_amount"] = round(by_tax[tid]["tax_amount"] + l.get("balance", 0), 2)

        return {"success": True, "report": "tax_report",
                "date_from": df, "date_to": dt,
                "data": list(by_tax.values()),
                "total_tax": round(sum(r["tax_amount"] for r in by_tax.values()), 2)}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/reports/analytic")
def report_analytic(
    plan_id: Optional[int] = Query(None),
    account_id: Optional[int] = Query(None),
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
):
    """Analytic Report — costs/revenues by analytic account"""
    try:
        client = _get_client()
        domain = []
        if account_id:
            domain.append(("account_id", "=", account_id))
        if date_from:
            domain.append(("date", ">=", date_from))
        if date_to:
            domain.append(("date", "<=", date_to))
        try:
            lines = client.search_read("account.analytic.line", domain,
                                        fields=["date", "name", "account_id", "partner_id",
                                                "amount", "unit_amount", "company_id"],
                                        limit=2000, order="date asc")
            total_amount = round(sum(l.get("amount", 0) for l in lines), 2)
            return {"success": True, "report": "analytic",
                    "data": lines, "count": len(lines),
                    "total_amount": total_amount}
        except Exception:
            return {"success": True, "report": "analytic", "data": [],
                    "note": "account.analytic.line not installed"}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/reports/budget-analysis")
def report_budget_analysis(
    budget_id: Optional[int] = Query(None),
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
):
    """Budget Analysis — planned vs actual vs theoretical"""
    try:
        client = _get_client()
        domain = []
        if budget_id:
            domain.append(("crossovered_budget_id", "=", budget_id))
        if date_from:
            domain.append(("date_from", ">=", date_from))
        if date_to:
            domain.append(("date_to", "<=", date_to))
        try:
            lines = client.search_read("crossovered.budget.lines", domain,
                                        fields=BUDGET_LINE_FIELDS, limit=500)
            total_planned = round(sum(l.get("planned_amount", 0) for l in lines), 2)
            total_practical = round(sum(l.get("practical_amount", 0) for l in lines), 2)
            total_theoretical = round(sum(l.get("theoritical_amount", 0) for l in lines), 2)
            return {"success": True, "report": "budget_analysis",
                    "data": lines, "count": len(lines),
                    "total_planned": total_planned,
                    "total_practical": total_practical,
                    "total_theoretical": total_theoretical,
                    "variance": round(total_practical - total_planned, 2)}
        except Exception:
            return {"success": True, "report": "budget_analysis", "data": [],
                    "note": "Budget module not installed"}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ══════════════════════════════════════════════════════════════════════════════
# FOLLOW-UP / DUNNING  (account.followup.report)
# ══════════════════════════════════════════════════════════════════════════════

@router.get("/followup")
def get_followup(
    search: Optional[str] = Query(None, description="Search by partner name"),
    offset: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
):
    """
    Partner overdue summary for follow-up / dunning.
    Returns partners with overdue invoices grouped by partner.
    """
    try:
        client = _get_client()
        today = date.today().isoformat()
        domain = [("move_type", "=", "out_invoice"), ("state", "=", "posted"),
                  ("payment_state", "in", ["not_paid", "partial"]),
                  ("invoice_date_due", "<", today)]
        if search:
            domain.append(("partner_id.name", "ilike", search))

        overdue = client.search_read("account.move", domain,
                                      fields=["partner_id", "name", "invoice_date_due",
                                              "amount_residual", "currency_id"],
                                      limit=2000, order="invoice_date_due asc")
        # Group by partner
        by_partner: dict = {}
        for inv in overdue:
            pid = inv["partner_id"][0] if isinstance(inv["partner_id"], list) else inv["partner_id"]
            pname = inv["partner_id"][1] if isinstance(inv["partner_id"], list) else str(pid)
            if pid not in by_partner:
                by_partner[pid] = {"partner_id": pid, "partner_name": pname,
                                    "invoice_count": 0, "total_overdue": 0, "invoices": []}
            by_partner[pid]["invoice_count"] += 1
            by_partner[pid]["total_overdue"] = round(
                by_partner[pid]["total_overdue"] + inv.get("amount_residual", 0), 2)
            by_partner[pid]["invoices"].append({
                "id": inv["id"], "name": inv["name"],
                "due_date": inv["invoice_date_due"],
                "amount_residual": inv["amount_residual"]
            })

        rows = sorted(by_partner.values(), key=lambda x: -x["total_overdue"])
        total_overdue_partners = len(rows)
        paginated = rows[offset: offset + limit]

        return {"success": True, "data": paginated,
                "total": total_overdue_partners,
                "total_overdue_amount": round(sum(r["total_overdue"] for r in rows), 2),
                "offset": offset, "limit": limit}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/followup/send")
def send_followup(req: FollowupSendRequest):
    """
    Send a dunning / follow-up email to a partner.
    Uses account.followup.report action_send_mail if available,
    otherwise falls back to creating a chatter message on the partner.
    """
    try:
        client = _get_client()
        partner = client.search_read("res.partner", [("id", "=", req.partner_id)],
                                      fields=["name", "email"], limit=1)
        if not partner:
            raise HTTPException(status_code=404,
                                detail=f"Partner {req.partner_id} not found")
        partner = partner[0]
        if not partner.get("email"):
            raise HTTPException(status_code=400,
                                detail=f"Partner '{partner['name']}' has no email address")

        try:
            # Odoo 17+ follow-up method
            client._execute("account.followup.report", "action_send_mail",
                             [],
                             {"options": {**req.options, "partner_id": req.partner_id}})
            return {"success": True,
                    "message": f"Follow-up email sent to {partner['name']} ({partner['email']})"}
        except Exception as e:
            logger.warning(f"account.followup.report.action_send_mail failed: {e}")
            # Fallback: log a note on the partner
            client._execute("res.partner", "message_post",
                             [req.partner_id],
                             {"body": "Follow-up reminder sent (via ZettaSynk)",
                              "message_type": "comment",
                              "subtype_xmlid": "mail.mt_note"})
            return {"success": True,
                    "message": f"Follow-up note logged for {partner['name']}. "
                               f"Direct email via account.followup.report not available.",
                    "note": "Install the account_followup module for full dunning support."}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
