"""
Accounting / Finance MCP Tool Definitions & Executor
Covers ALL Odoo Accounting models for read (MCP JSON layer) and
write/CRUD operations (Agentic AI layer).

Models registered (account module):
  account.move, account.move.line, account.payment, account.payment.register,
  account.bank.statement, account.bank.statement.line, account.reconcile.model,
  account.account, account.journal, account.tax, account.tax.group,
  account.fiscal.position, account.fiscal.position.tax, account.payment.term,
  account.analytic.plan, account.analytic.account, account.analytic.line,
  account.asset, account.asset.category, account.deferred.revenue,
  account.deferred.expense, account.budget.post, crossovered.budget,
  crossovered.budget.lines, account.intrastat.report, res.currency,
  res.currency.rate, account.followup.report, account.batch.payment, account.group

move_type: out_invoice=Customer Invoice, out_refund=Customer Credit Note,
           in_invoice=Vendor Bill, in_refund=Vendor Credit Note, entry=Journal Entry
Odoo 17+: analytic_distribution is JSON field on move lines, company_id from session
"""

import json
import logging
import sys

logger = logging.getLogger("agent.tools.finance")
if not logger.handlers:
    _h = logging.StreamHandler(sys.stderr)
    _h.setFormatter(logging.Formatter(
        "[%(asctime)s] [FINANCE-TOOL] %(levelname)s  %(message)s",
        datefmt="%H:%M:%S"
    ))
    logger.addHandler(_h)
    logger.propagate = False

# ══════════════════════════════════════════════════════════════════════════════
# TOOL DEFINITIONS  (OpenAI function-calling / MCP format)
# All 30 accounting models are covered here.
# ══════════════════════════════════════════════════════════════════════════════

FINANCE_TOOL_DEFINITIONS = [

    # ── 1. INVOICES / BILLS / CREDIT NOTES / JOURNAL ENTRIES ─────────────────
    {
        "type": "function",
        "function": {
            "name": "accounting_get_invoices",
            "description": (
                "Search and retrieve invoices, bills, credit notes, or journal entries from Odoo (account.move). "
                "move_type: out_invoice=Customer Invoice, out_refund=Customer Credit Note, "
                "in_invoice=Vendor Bill, in_refund=Vendor Credit Note, entry=Journal Entry. "
                "Use when the user asks about invoices, bills, receivables, payables, or accounting moves."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "move_type": {
                        "type": "string",
                        "description": "out_invoice, out_refund, in_invoice, in_refund, or entry. Leave blank for all."
                    },
                    "state": {
                        "type": "string",
                        "description": "draft, posted, or cancel"
                    },
                    "search": {
                        "type": "string",
                        "description": "Search by partner name, invoice number, or reference"
                    },
                    "journal": {
                        "type": "string",
                        "description": "Filter by journal name (e.g. Customer Invoices, Vendor Bills, Bank)"
                    },
                    "date_from": {"type": "string", "description": "YYYY-MM-DD"},
                    "date_to": {"type": "string", "description": "YYYY-MM-DD"},
                    "overdue_only": {
                        "type": "boolean",
                        "description": "If true, return only overdue past-due invoices"
                    },
                    "limit": {"type": "integer", "description": "Max records (default 20, max 100)", "default": 20}
                },
                "required": []
            }
        }
    },

    # ── 2. INVOICE LINES ──────────────────────────────────────────────────────
    {
        "type": "function",
        "function": {
            "name": "accounting_get_invoice_lines",
            "description": (
                "Retrieve journal entry lines (account.move.line) for a specific invoice or move. "
                "Use when the user asks for line-item details, tax lines, or debit/credit breakdown."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "move_id": {"type": "integer", "description": "ID of the account.move (required)"}
                },
                "required": ["move_id"]
            }
        }
    },

    # ── 3. PAYMENTS ───────────────────────────────────────────────────────────
    {
        "type": "function",
        "function": {
            "name": "accounting_get_payments",
            "description": (
                "Retrieve payments (account.payment). "
                "Use when the user asks about customer receipts, vendor payments, or bank transfers."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "payment_type": {"type": "string", "description": "inbound or outbound"},
                    "state": {"type": "string", "description": "draft, posted, reconciled, cancelled"},
                    "journal": {"type": "string", "description": "Journal name (e.g. Bank, Cash)"},
                    "search": {"type": "string", "description": "Search by partner or payment reference"},
                    "date_from": {"type": "string", "description": "YYYY-MM-DD"},
                    "date_to": {"type": "string", "description": "YYYY-MM-DD"},
                    "limit": {"type": "integer", "default": 20}
                },
                "required": []
            }
        }
    },

    # ── 4. BATCH PAYMENTS ─────────────────────────────────────────────────────
    {
        "type": "function",
        "function": {
            "name": "accounting_get_batch_payments",
            "description": (
                "Retrieve batch payments (account.batch.payment). "
                "Use when the user asks about grouped/bulk payments or SEPA batches."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "state": {"type": "string", "description": "draft, sent, or reconciled"},
                    "limit": {"type": "integer", "default": 20}
                },
                "required": []
            }
        }
    },

    # ── 5. BANK STATEMENTS ────────────────────────────────────────────────────
    {
        "type": "function",
        "function": {
            "name": "accounting_get_bank_statements",
            "description": (
                "Retrieve bank statements (account.bank.statement) and their reconciliation status. "
                "Use when the user asks about bank statements, reconciliation, or bank transactions."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "journal": {"type": "string", "description": "Journal name (e.g. Bank, Cash)"},
                    "state": {"type": "string", "description": "open or posted"},
                    "date_from": {"type": "string", "description": "YYYY-MM-DD"},
                    "date_to": {"type": "string", "description": "YYYY-MM-DD"},
                    "limit": {"type": "integer", "default": 20}
                },
                "required": []
            }
        }
    },

    # ── 6. BANK STATEMENT LINES ───────────────────────────────────────────────
    {
        "type": "function",
        "function": {
            "name": "accounting_get_bank_statement_lines",
            "description": (
                "Retrieve individual bank statement lines (account.bank.statement.line). "
                "Use when the user asks about unreconciled transactions or bank line details."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "statement_id": {"type": "integer", "description": "ID of the bank statement"},
                    "reconciled": {"type": "boolean", "description": "true=reconciled, false=unreconciled"},
                    "limit": {"type": "integer", "default": 50}
                },
                "required": []
            }
        }
    },

    # ── 7. RECONCILIATION MODELS ──────────────────────────────────────────────
    {
        "type": "function",
        "function": {
            "name": "accounting_get_reconcile_models",
            "description": (
                "Retrieve bank reconciliation models/rules (account.reconcile.model). "
                "Use when the user asks about auto-reconciliation rules or matching rules."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "rule_type": {
                        "type": "string",
                        "description": "writeoff_button, writeoff_suggestion, or invoice_matching"
                    }
                },
                "required": []
            }
        }
    },

    # ── 8. CHART OF ACCOUNTS ──────────────────────────────────────────────────
    {
        "type": "function",
        "function": {
            "name": "accounting_get_chart_of_accounts",
            "description": (
                "Retrieve the Chart of Accounts (account.account). "
                "Use when the user asks about accounts, GL accounts, account codes, or the chart of accounts."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "search": {"type": "string", "description": "Search by account name or code"},
                    "account_type": {
                        "type": "string",
                        "description": (
                            "asset_receivable, asset_cash, asset_current, asset_non_current, "
                            "asset_prepayments, asset_fixed, liability_payable, liability_credit_card, "
                            "liability_current, liability_non_current, equity, equity_unaffected, "
                            "income, income_other, expense, expense_depreciation, "
                            "expense_direct_cost, off_balance"
                        )
                    },
                    "group_id": {"type": "integer", "description": "Filter by account group ID"},
                    "active": {"type": "boolean", "description": "Active status (default true)", "default": True},
                    "limit": {"type": "integer", "default": 50}
                },
                "required": []
            }
        }
    },

    # ── 9. ACCOUNT GROUPS ─────────────────────────────────────────────────────
    {
        "type": "function",
        "function": {
            "name": "accounting_get_account_groups",
            "description": (
                "Retrieve account groups (account.group) — the CoA hierarchy above individual accounts. "
                "Use when the user asks about account groupings or CoA hierarchy."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "search": {"type": "string", "description": "Search by group name or code prefix"}
                },
                "required": []
            }
        }
    },

    # ── 10. JOURNALS ──────────────────────────────────────────────────────────
    {
        "type": "function",
        "function": {
            "name": "accounting_get_journals",
            "description": (
                "Retrieve accounting journals (account.journal). "
                "Use when the user asks about journals, journal setup, or which journals exist."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "journal_type": {
                        "type": "string",
                        "description": "sale, purchase, cash, bank, or general"
                    },
                    "search": {"type": "string", "description": "Search by journal name or code"}
                },
                "required": []
            }
        }
    },

    # ── 11. TAXES ─────────────────────────────────────────────────────────────
    {
        "type": "function",
        "function": {
            "name": "accounting_get_taxes",
            "description": (
                "Retrieve taxes (account.tax) and tax groups (account.tax.group). "
                "Use when the user asks about tax rates, VAT, GST, tax configuration, or tax groups."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "type_tax_use": {
                        "type": "string",
                        "description": "sale (customer), purchase (vendor), or none"
                    },
                    "search": {"type": "string", "description": "Search by tax name"},
                    "active": {"type": "boolean", "description": "Filter by active status"},
                    "include_groups": {
                        "type": "boolean",
                        "description": "If true, also return tax groups",
                        "default": False
                    }
                },
                "required": []
            }
        }
    },

    # ── 12. FISCAL POSITIONS ──────────────────────────────────────────────────
    {
        "type": "function",
        "function": {
            "name": "accounting_get_fiscal_positions",
            "description": (
                "Retrieve fiscal positions and their tax/account mappings "
                "(account.fiscal.position + account.fiscal.position.tax). "
                "Use when the user asks about fiscal positions, tax mapping, or country-specific tax rules."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "search": {"type": "string", "description": "Search by fiscal position name"},
                    "include_mappings": {
                        "type": "boolean",
                        "description": "If true, include tax mapping lines",
                        "default": True
                    }
                },
                "required": []
            }
        }
    },

    # ── 13. PAYMENT TERMS ─────────────────────────────────────────────────────
    {
        "type": "function",
        "function": {
            "name": "accounting_get_payment_terms",
            "description": (
                "Retrieve payment terms (account.payment.term). "
                "Use when the user asks about payment terms, due date rules, or net-30/net-60 terms."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "search": {"type": "string", "description": "Search by payment term name"}
                },
                "required": []
            }
        }
    },

    # ── 14. ANALYTIC ACCOUNTS / PLANS / LINES ─────────────────────────────────
    {
        "type": "function",
        "function": {
            "name": "accounting_get_analytic",
            "description": (
                "Retrieve analytic plans (account.analytic.plan), analytic accounts "
                "(account.analytic.account), and analytic lines (account.analytic.line). "
                "Use when the user asks about cost centres, projects, analytic accounting, or profit centres. "
                "Odoo 17+: analytic_distribution JSON field is used on move lines."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "fetch": {
                        "type": "string",
                        "description": "plans, accounts, or lines",
                        "default": "accounts"
                    },
                    "plan_id": {"type": "integer", "description": "Filter accounts by plan ID"},
                    "search": {"type": "string", "description": "Search by name"},
                    "date_from": {"type": "string", "description": "Filter lines from YYYY-MM-DD"},
                    "date_to": {"type": "string", "description": "Filter lines to YYYY-MM-DD"},
                    "limit": {"type": "integer", "default": 50}
                },
                "required": []
            }
        }
    },

    # ── 15. ASSETS ────────────────────────────────────────────────────────────
    {
        "type": "function",
        "function": {
            "name": "accounting_get_assets",
            "description": (
                "Retrieve fixed assets (account.asset) and asset models/categories (account.asset.category). "
                "Use when the user asks about assets, depreciation schedules, or fixed assets register."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "fetch": {
                        "type": "string",
                        "description": "assets or categories",
                        "default": "assets"
                    },
                    "state": {
                        "type": "string",
                        "description": "draft, open, paused, close, or cancelled"
                    },
                    "search": {"type": "string", "description": "Search by asset name"},
                    "limit": {"type": "integer", "default": 20}
                },
                "required": []
            }
        }
    },

    # ── 16. DEFERRED REVENUE / EXPENSES ──────────────────────────────────────
    {
        "type": "function",
        "function": {
            "name": "accounting_get_deferred",
            "description": (
                "Retrieve deferred revenue (account.deferred.revenue) or deferred expenses "
                "(account.deferred.expense). "
                "Use when the user asks about deferred revenue, prepaid expenses, or accruals."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "deferred_type": {
                        "type": "string",
                        "description": "revenue or expense",
                        "default": "revenue"
                    },
                    "state": {"type": "string", "description": "draft, in_progress, or closed"},
                    "limit": {"type": "integer", "default": 20}
                },
                "required": []
            }
        }
    },

    # ── 17. BUDGETS ───────────────────────────────────────────────────────────
    {
        "type": "function",
        "function": {
            "name": "accounting_get_budgets",
            "description": (
                "Retrieve budgets (crossovered.budget), budget lines (crossovered.budget.lines), "
                "and budgetary positions (account.budget.post). "
                "Use when the user asks about budgets, budget vs actuals, or budget positions."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "fetch": {
                        "type": "string",
                        "description": "budgets, lines, or positions",
                        "default": "budgets"
                    },
                    "budget_id": {"type": "integer", "description": "Filter lines by budget ID"},
                    "state": {
                        "type": "string",
                        "description": "draft, confirm, validate, done, or cancel"
                    },
                    "date_from": {"type": "string", "description": "YYYY-MM-DD"},
                    "date_to": {"type": "string", "description": "YYYY-MM-DD"},
                    "limit": {"type": "integer", "default": 20}
                },
                "required": []
            }
        }
    },

    # ── 18. CURRENCIES ────────────────────────────────────────────────────────
    {
        "type": "function",
        "function": {
            "name": "accounting_get_currencies",
            "description": (
                "Retrieve currencies (res.currency) and exchange rates (res.currency.rate). "
                "Use when the user asks about currencies, exchange rates, or multi-currency setup."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "active_only": {
                        "type": "boolean",
                        "description": "Return only active currencies (default true)",
                        "default": True
                    },
                    "include_rates": {
                        "type": "boolean",
                        "description": "Also return latest exchange rates",
                        "default": False
                    },
                    "currency_code": {
                        "type": "string",
                        "description": "Filter by code (e.g. USD, EUR, GBP)"
                    }
                },
                "required": []
            }
        }
    },

    # ── 19. ACCOUNTING KPI STATS ──────────────────────────────────────────────
    {
        "type": "function",
        "function": {
            "name": "accounting_get_stats",
            "description": (
                "Get Accounting KPI summary: total revenue (posted customer invoices), "
                "outstanding receivables (unpaid customer invoices), "
                "outstanding payables (unpaid vendor bills), overdue invoices count and amount, "
                "payments this month, draft documents count. "
                "Use when the user asks for an accounting overview, finance summary, or KPIs."
            ),
            "parameters": {
                "type": "object",
                "properties": {},
                "required": []
            }
        }
    },

    # ══════════════════════════════════════════════════════════════════════════
    # CRUD / WRITE TOOLS
    # ══════════════════════════════════════════════════════════════════════════

    # ── 20. CREATE INVOICE / BILL / CREDIT NOTE ───────────────────────────────
    {
        "type": "function",
        "function": {
            "name": "accounting_create_invoice",
            "description": (
                "Create a new customer invoice, vendor bill, or credit note in Odoo (account.move). "
                "Created in draft — use accounting_post_invoice to confirm/post it."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "move_type": {
                        "type": "string",
                        "description": "out_invoice (default), in_invoice, out_refund, or in_refund",
                        "default": "out_invoice"
                    },
                    "partner_name": {"type": "string", "description": "Customer or vendor name"},
                    "partner_id": {"type": "integer", "description": "Odoo partner ID"},
                    "invoice_date": {"type": "string", "description": "YYYY-MM-DD (defaults to today)"},
                    "invoice_date_due": {"type": "string", "description": "Due date YYYY-MM-DD"},
                    "journal_id": {"type": "integer", "description": "Journal ID"},
                    "currency_id": {"type": "integer", "description": "Currency ID"},
                    "payment_term_id": {"type": "integer", "description": "Payment term ID"},
                    "ref": {"type": "string", "description": "External reference / PO number"},
                    "narration": {"type": "string", "description": "Internal notes"},
                    "lines": {
                        "type": "array",
                        "description": "Invoice line items",
                        "items": {
                            "type": "object",
                            "properties": {
                                "name": {"type": "string", "description": "Line description (required)"},
                                "quantity": {"type": "number", "description": "Quantity (default 1)"},
                                "price_unit": {"type": "number", "description": "Unit price"},
                                "account_id": {"type": "integer", "description": "GL account ID"},
                                "tax_ids": {
                                    "type": "array",
                                    "items": {"type": "integer"},
                                    "description": "Tax IDs to apply"
                                },
                                "analytic_distribution": {
                                    "type": "object",
                                    "description": "Odoo 17+ analytic distribution JSON: {account_id_str: percentage}"
                                }
                            },
                            "required": ["name"]
                        }
                    }
                },
                "required": []
            }
        }
    },

    # ── 21. UPDATE INVOICE ────────────────────────────────────────────────────
    {
        "type": "function",
        "function": {
            "name": "accounting_update_invoice",
            "description": (
                "Update an existing draft invoice/bill in Odoo. "
                "Use when the user wants to edit an invoice before posting."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "move_id": {"type": "integer", "description": "ID of the account.move (required)"},
                    "ref": {"type": "string", "description": "External reference"},
                    "invoice_date": {"type": "string", "description": "YYYY-MM-DD"},
                    "invoice_date_due": {"type": "string", "description": "YYYY-MM-DD"},
                    "payment_term_id": {"type": "integer", "description": "Payment term ID"},
                    "narration": {"type": "string", "description": "Notes"}
                },
                "required": ["move_id"]
            }
        }
    },

    # ── 22. POST INVOICE ──────────────────────────────────────────────────────
    {
        "type": "function",
        "function": {
            "name": "accounting_post_invoice",
            "description": (
                "Confirm/post a draft invoice, bill, or journal entry in Odoo (action_post). "
                "After posting, the document gets a sequence number."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "move_id": {"type": "integer", "description": "ID of the account.move to post (required)"}
                },
                "required": ["move_id"]
            }
        }
    },

    # ── 23. RESET TO DRAFT ────────────────────────────────────────────────────
    {
        "type": "function",
        "function": {
            "name": "accounting_reset_invoice_to_draft",
            "description": (
                "Reset a posted invoice or bill back to draft state (button_draft). "
                "Only works if the invoice has no registered payments."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "move_id": {"type": "integer", "description": "ID of the account.move (required)"}
                },
                "required": ["move_id"]
            }
        }
    },

    # ── 24. CANCEL INVOICE ────────────────────────────────────────────────────
    {
        "type": "function",
        "function": {
            "name": "accounting_cancel_invoice",
            "description": (
                "Cancel a draft invoice or bill (button_cancel). "
                "For posted invoices, use accounting_reverse_invoice instead."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "move_id": {"type": "integer", "description": "ID of the account.move (required)"}
                },
                "required": ["move_id"]
            }
        }
    },

    # ── 25. REGISTER PAYMENT ──────────────────────────────────────────────────
    {
        "type": "function",
        "function": {
            "name": "accounting_register_payment",
            "description": (
                "Register a payment for an invoice or bill in Odoo. "
                "Use when the user wants to mark an invoice as paid or record a receipt. "
                "Creates account.payment linked to the invoice and reconciles it."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "move_id": {"type": "integer", "description": "ID of the posted invoice/bill (required)"},
                    "payment_date": {"type": "string", "description": "YYYY-MM-DD (defaults to today)"},
                    "journal_id": {"type": "integer", "description": "Payment journal ID"},
                    "journal_name": {"type": "string", "description": "Payment journal name (e.g. Bank, Cash)"},
                    "amount": {"type": "number", "description": "Amount to pay (defaults to full outstanding)"},
                    "memo": {"type": "string", "description": "Payment memo / reference"}
                },
                "required": ["move_id"]
            }
        }
    },

    # ── 26. CREATE JOURNAL ENTRY ──────────────────────────────────────────────
    {
        "type": "function",
        "function": {
            "name": "accounting_create_journal_entry",
            "description": (
                "Create a manual journal entry (account.move with move_type=entry). "
                "Lines must balance: sum of debits must equal sum of credits. "
                "Entry is created in draft — use accounting_post_invoice to post it."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "journal_id": {"type": "integer", "description": "Journal ID"},
                    "journal_name": {"type": "string", "description": "Journal name to look up"},
                    "date": {"type": "string", "description": "YYYY-MM-DD (defaults to today)"},
                    "ref": {"type": "string", "description": "Entry reference"},
                    "lines": {
                        "type": "array",
                        "description": "Journal lines — must balance (sum debits = sum credits)",
                        "items": {
                            "type": "object",
                            "properties": {
                                "account_id": {"type": "integer", "description": "GL account ID"},
                                "account_code": {"type": "string", "description": "GL account code to look up"},
                                "name": {"type": "string", "description": "Line label"},
                                "debit": {"type": "number", "description": "Debit amount"},
                                "credit": {"type": "number", "description": "Credit amount"},
                                "partner_id": {"type": "integer", "description": "Optional partner ID"},
                                "analytic_distribution": {
                                    "type": "object",
                                    "description": "Odoo 17+ analytic distribution JSON"
                                }
                            },
                            "required": []
                        }
                    }
                },
                "required": []
            }
        }
    },

    # ── 27. CREATE STANDALONE PAYMENT ─────────────────────────────────────────
    {
        "type": "function",
        "function": {
            "name": "accounting_create_payment",
            "description": (
                "Create a standalone payment (account.payment) not linked to an invoice. "
                "Use for direct bank transfers, cash payments, or advance payments."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "payment_type": {
                        "type": "string",
                        "description": "inbound (receive money) or outbound (send money) (required)"
                    },
                    "partner_type": {"type": "string", "description": "customer or supplier", "default": "customer"},
                    "partner_name": {"type": "string", "description": "Partner name to look up"},
                    "partner_id": {"type": "integer", "description": "Partner ID"},
                    "amount": {"type": "number", "description": "Payment amount (required)"},
                    "currency_id": {"type": "integer", "description": "Currency ID"},
                    "journal_id": {"type": "integer", "description": "Payment journal ID"},
                    "journal_name": {"type": "string", "description": "Journal name (e.g. Bank, Cash)"},
                    "date": {"type": "string", "description": "YYYY-MM-DD (defaults to today)"},
                    "memo": {"type": "string", "description": "Payment memo / reference"}
                },
                "required": ["payment_type", "amount"]
            }
        }
    },

    # ── 28. CREATE GL ACCOUNT ─────────────────────────────────────────────────
    {
        "type": "function",
        "function": {
            "name": "accounting_create_account",
            "description": (
                "Create a new GL account in the Chart of Accounts (account.account). "
                "Use when the user wants to add a new account."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "code": {"type": "string", "description": "Account code e.g. 1200 (required)"},
                    "name": {"type": "string", "description": "Account name (required)"},
                    "account_type": {
                        "type": "string",
                        "description": (
                            "Required: asset_receivable, asset_cash, asset_current, asset_non_current, "
                            "asset_fixed, liability_payable, liability_current, liability_non_current, "
                            "equity, income, income_other, expense, expense_depreciation"
                        )
                    },
                    "currency_id": {"type": "integer", "description": "Fixed currency ID"},
                    "group_id": {"type": "integer", "description": "Account group ID"},
                    "tag_ids": {"type": "array", "items": {"type": "integer"}, "description": "Tag IDs"},
                    "reconcile": {"type": "boolean", "description": "Allow reconciliation"}
                },
                "required": ["code", "name", "account_type"]
            }
        }
    },

    # ── 29. CREATE ASSET ──────────────────────────────────────────────────────
    {
        "type": "function",
        "function": {
            "name": "accounting_create_asset",
            "description": (
                "Create a new fixed asset record (account.asset). "
                "After creation, call accounting_compute_asset_depreciation to generate the depreciation board."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "name": {"type": "string", "description": "Asset name (required)"},
                    "original_value": {"type": "number", "description": "Purchase value (required)"},
                    "account_asset_id": {"type": "integer", "description": "Asset GL account ID"},
                    "account_depreciation_id": {"type": "integer", "description": "Accumulated depreciation account"},
                    "account_depreciation_expense_id": {"type": "integer", "description": "Depreciation expense account"},
                    "journal_id": {"type": "integer", "description": "Journal for depreciation entries"},
                    "asset_type": {"type": "string", "description": "purchase, sale, or expense", "default": "purchase"},
                    "method": {"type": "string", "description": "linear (straight-line) or degressive", "default": "linear"},
                    "method_number": {"type": "integer", "description": "Number of depreciation periods"},
                    "method_period": {"type": "integer", "description": "Period in months (1=monthly, 12=yearly)"},
                    "date": {"type": "string", "description": "Acquisition date YYYY-MM-DD"},
                    "model_id": {"type": "integer", "description": "Asset model/category ID"}
                },
                "required": ["name", "original_value"]
            }
        }
    },

    # ── 30. COMPUTE ASSET DEPRECIATION ───────────────────────────────────────
    {
        "type": "function",
        "function": {
            "name": "accounting_compute_asset_depreciation",
            "description": (
                "Compute the depreciation board for an asset (compute_depreciation_board). "
                "Call after creating an asset to generate its depreciation schedule."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "asset_id": {"type": "integer", "description": "ID of the account.asset (required)"}
                },
                "required": ["asset_id"]
            }
        }
    },

    # ── 31. RECONCILE BANK STATEMENT LINE ─────────────────────────────────────
    {
        "type": "function",
        "function": {
            "name": "accounting_reconcile_bank_line",
            "description": (
                "Reconcile a bank statement line (account.bank.statement.line) with "
                "existing accounting move lines. "
                "Use when the user wants to match bank transactions to invoices or payments."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "statement_line_id": {"type": "integer", "description": "Bank statement line ID (required)"},
                    "move_line_ids": {
                        "type": "array",
                        "items": {"type": "integer"},
                        "description": "account.move.line IDs to reconcile with"
                    }
                },
                "required": ["statement_line_id"]
            }
        }
    },

    # ── 32. REVERSE / CREDIT NOTE ─────────────────────────────────────────────
    {
        "type": "function",
        "function": {
            "name": "accounting_reverse_invoice",
            "description": (
                "Create a reversal (credit note) for a posted invoice or bill. "
                "Use when the user wants to reverse, cancel, or credit-note a posted invoice."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "move_id": {"type": "integer", "description": "ID of the posted account.move (required)"},
                    "reason": {"type": "string", "description": "Reason for the reversal"},
                    "date": {"type": "string", "description": "Reversal date YYYY-MM-DD (defaults to today)"},
                    "refund_method": {
                        "type": "string",
                        "description": "refund=partial, cancel=full cancel+reconcile, modify=cancel+new draft",
                        "default": "refund"
                    }
                },
                "required": ["move_id"]
            }
        }
    },
]

# ══════════════════════════════════════════════════════════════════════════════
# FIELD MAPS
# ══════════════════════════════════════════════════════════════════════════════

_MOVE_READ_FIELDS = [
    "name", "move_type", "state", "partner_id", "invoice_date",
    "invoice_date_due", "journal_id", "currency_id", "amount_untaxed",
    "amount_tax", "amount_total", "amount_residual", "ref",
    "payment_state", "narration", "create_date", "invoice_user_id",
    "invoice_payment_term_id", "line_ids", "invoice_line_ids",
]

_MOVE_LINE_READ_FIELDS = [
    "name", "account_id", "partner_id", "debit", "credit", "balance",
    "amount_currency", "currency_id", "quantity", "price_unit",
    "price_subtotal", "price_total", "tax_ids", "tax_line_id",
    "analytic_distribution", "move_id", "date", "ref",
    "reconciled", "full_reconcile_id",
]

_PAYMENT_READ_FIELDS = [
    "name", "payment_type", "partner_type", "partner_id", "amount",
    "currency_id", "date", "journal_id", "state", "memo",
    "move_id", "reconciled_invoice_ids", "reconciled_bill_ids",
    "is_reconciled", "create_date",
]

_ACCOUNT_READ_FIELDS = [
    "code", "name", "account_type", "currency_id", "reconcile",
    "deprecated", "group_id", "tag_ids", "company_id",
]

_JOURNAL_READ_FIELDS = [
    "name", "code", "type", "currency_id", "default_account_id",
    "company_id", "active", "sequence",
]

_TAX_READ_FIELDS = [
    "name", "type_tax_use", "amount_type", "amount", "active",
    "tax_group_id", "description", "price_include",
    "include_base_amount", "company_id",
]

_ASSET_READ_FIELDS = [
    "name", "state", "original_value", "book_value", "value_residual",
    "method", "method_number", "method_period", "date",
    "account_asset_id", "account_depreciation_id",
    "account_depreciation_expense_id", "journal_id",
    "depreciation_move_ids", "model_id", "company_id",
]

_BANK_STMT_READ_FIELDS = [
    "name", "date", "journal_id", "state", "balance_start",
    "balance_end_real", "balance_end", "currency_id",
    "line_ids", "company_id",
]

_BANK_STMT_LINE_READ_FIELDS = [
    "statement_id", "date", "payment_ref", "partner_id", "amount",
    "currency_id", "journal_id", "is_reconciled", "move_id",
    "transaction_type", "narration",
]

_ANALYTIC_ACCOUNT_READ_FIELDS = [
    "name", "code", "plan_id", "partner_id", "company_id",
    "active", "balance", "debit", "credit",
]

_ANALYTIC_LINE_READ_FIELDS = [
    "name", "date", "account_id", "partner_id", "amount",
    "unit_amount", "move_line_id", "company_id",
]

_CURRENCY_READ_FIELDS = [
    "name", "symbol", "full_name", "active", "rounding",
    "decimal_places", "position",
]

_PAYMENT_TERM_READ_FIELDS = [
    "name", "active", "note", "line_ids", "company_id",
]

_FISCAL_POS_READ_FIELDS = [
    "name", "active", "auto_apply", "country_id", "country_group_id",
    "tax_ids", "account_ids", "company_id",
]

_BUDGET_READ_FIELDS = [
    "name", "date_from", "date_to", "state", "user_id",
    "account_ids", "crossovered_budget_line", "company_id",
]

_BUDGET_LINE_READ_FIELDS = [
    "crossovered_budget_id", "analytic_account_id", "general_budget_id",
    "date_from", "date_to", "planned_amount", "practical_amount",
    "theoritical_amount", "percentage",
]


# ══════════════════════════════════════════════════════════════════════════════
# EXECUTOR
# ══════════════════════════════════════════════════════════════════════════════

def _get_all_clients_for_tools(primary_client):
    from app.services.multi_client import get_all_clients
    clients = get_all_clients()
    return clients if clients else ([primary_client] if primary_client else [])


async def execute_finance_tool(tool_name: str, arguments: dict, client, **kwargs) -> dict:
    """
    Execute any Accounting/Finance tool.
    Called by the central dispatcher in app/core/tools/__init__.py.
    """
    logger.info(f"▶ execute_finance_tool: {tool_name} | args={json.dumps(arguments, default=str)}")

    # Read tools aggregate from all clients
    read_tools = {"accounting_get_invoices", "accounting_get_invoice_lines",
                  "accounting_get_payments", "accounting_get_batch_payments",
                  "accounting_get_bank_statements", "accounting_get_bank_statement_lines",
                  "accounting_get_reconcile_models", "accounting_get_chart_of_accounts",
                  "accounting_get_account_groups", "accounting_get_journals",
                  "accounting_get_taxes", "accounting_get_fiscal_positions",
                  "accounting_get_payment_terms", "accounting_get_analytic",
                  "accounting_get_assets", "accounting_get_deferred",
                  "accounting_get_budgets", "accounting_get_currencies",
                  "accounting_get_stats"}

    if tool_name in read_tools:
        all_clients = _get_all_clients_for_tools(client)
        if not all_clients:
            return {"error": "Odoo not connected. Please check the Odoo service."}
        try:
            if tool_name == "accounting_get_stats":
                return await _multi_finance_get_stats(all_clients)
            # For most read tools, try each client and aggregate list results
            return await _multi_finance_read(tool_name, arguments, all_clients)
        except Exception as e:
            import traceback
            logger.error(f"❌ {tool_name} exception: {e}\n{traceback.format_exc()}")
            return {"error": str(e)}

    # Write tools use single client
    if not client:
        logger.error(f"❌ {tool_name}: Odoo client is None")
        return {"error": "Odoo not connected. Please check the Odoo service."}

    try:
        # ── WRITE tools ─────────────────────────────────────────────────────
        if tool_name == "accounting_create_invoice":
            return await _create_invoice(arguments, client)
        elif tool_name == "accounting_update_invoice":
            return await _update_invoice(arguments, client)
        elif tool_name == "accounting_post_invoice":
            return await _post_invoice(arguments, client)
        elif tool_name == "accounting_reset_invoice_to_draft":
            return await _reset_to_draft(arguments, client)
        elif tool_name == "accounting_cancel_invoice":
            return await _cancel_invoice(arguments, client)
        elif tool_name == "accounting_register_payment":
            return await _register_payment(arguments, client)
        elif tool_name == "accounting_create_journal_entry":
            return await _create_journal_entry(arguments, client)
        elif tool_name == "accounting_create_payment":
            return await _create_payment(arguments, client)
        elif tool_name == "accounting_create_account":
            return await _create_account(arguments, client)
        elif tool_name == "accounting_create_asset":
            return await _create_asset(arguments, client)
        elif tool_name == "accounting_compute_asset_depreciation":
            return await _compute_asset_depreciation(arguments, client)
        elif tool_name == "accounting_reconcile_bank_line":
            return await _reconcile_bank_line(arguments, client)
        elif tool_name == "accounting_reverse_invoice":
            return await _reverse_invoice(arguments, client)
        else:
            return {"error": f"Unknown Accounting tool: {tool_name}"}

    except Exception as e:
        import traceback
        logger.error(f"❌ {tool_name} exception: {e}\n{traceback.format_exc()}")
        return {"error": str(e)}


# Map read tool names to their handler functions (resolved lazily)
_READ_TOOL_HANDLERS = {
    "accounting_get_invoices": "_get_invoices",
    "accounting_get_invoice_lines": "_get_invoice_lines",
    "accounting_get_payments": "_get_payments",
    "accounting_get_batch_payments": "_get_batch_payments",
    "accounting_get_bank_statements": "_get_bank_statements",
    "accounting_get_bank_statement_lines": "_get_bank_statement_lines",
    "accounting_get_reconcile_models": "_get_reconcile_models",
    "accounting_get_chart_of_accounts": "_get_chart_of_accounts",
    "accounting_get_account_groups": "_get_account_groups",
    "accounting_get_journals": "_get_journals",
    "accounting_get_taxes": "_get_taxes",
    "accounting_get_fiscal_positions": "_get_fiscal_positions",
    "accounting_get_payment_terms": "_get_payment_terms",
    "accounting_get_analytic": "_get_analytic",
    "accounting_get_assets": "_get_assets",
    "accounting_get_deferred": "_get_deferred",
    "accounting_get_budgets": "_get_budgets",
    "accounting_get_currencies": "_get_currencies",
}


async def _multi_finance_read(tool_name, args, clients):
    """Run a read handler against all clients, merge dict results (summing 'total', extending lists)."""
    import importlib, sys
    handler_name = _READ_TOOL_HANDLERS.get(tool_name)
    handler = globals().get(handler_name)
    if not handler:
        return {"error": f"Handler not found for {tool_name}"}

    merged = {}
    for c in clients:
        try:
            r = await handler(args, c)
            if not merged:
                merged = r
            else:
                # Merge: extend lists, sum numbers
                for k, v in r.items():
                    if isinstance(v, list):
                        merged.setdefault(k, []).extend(v)
                    elif isinstance(v, (int, float)) and k in ("total", "count", "returned"):
                        merged[k] = merged.get(k, 0) + v
                    # skip other scalars (keep first)
        except Exception as e:
            logger.warning(f"{tool_name} skipping client: {e}")

    if not merged:
        merged = {"error": "No data available from any Odoo connection"}
    return merged


async def _multi_finance_get_stats(clients):
    """Aggregate accounting stats across all clients."""
    merged = {"total_revenue": 0, "total_outstanding_receivables": 0,
              "total_outstanding_payables": 0, "overdue_invoices_count": 0,
              "overdue_invoices_amount": 0, "payments_this_month": 0,
              "draft_documents_count": 0, "total_posted_invoices": 0,
              "total_posted_bills": 0}
    for c in clients:
        try:
            r = await _get_stats(c)
            for k in merged:
                merged[k] += r.get(k, 0)
        except Exception as e:
            logger.warning(f"accounting_get_stats skipping client: {e}")
    # Round money fields
    for k in ["total_revenue", "total_outstanding_receivables", "total_outstanding_payables",
              "overdue_invoices_amount", "payments_this_month"]:
        merged[k] = round(merged[k], 2)
    return merged


# ══════════════════════════════════════════════════════════════════════════════
# READ HANDLERS
# ══════════════════════════════════════════════════════════════════════════════

async def _get_invoices(args: dict, client) -> dict:
    domain = []
    move_type = args.get("move_type")
    if move_type:
        domain.append(("move_type", "=", move_type))
    else:
        domain.append(("move_type", "in", ["out_invoice", "out_refund", "in_invoice", "in_refund", "entry"]))

    if args.get("state"):
        domain.append(("state", "=", args["state"]))
    if args.get("journal"):
        domain.append(("journal_id.name", "ilike", args["journal"]))
    if args.get("date_from"):
        domain.append(("invoice_date", ">=", args["date_from"]))
    if args.get("date_to"):
        domain.append(("invoice_date", "<=", args["date_to"]))
    if args.get("search"):
        domain += ["|", "|",
                   ("name", "ilike", args["search"]),
                   ("partner_id.name", "ilike", args["search"]),
                   ("ref", "ilike", args["search"])]
    if args.get("overdue_only"):
        from datetime import date
        today = date.today().isoformat()
        domain += [("payment_state", "in", ["not_paid", "partial"]),
                   ("invoice_date_due", "<", today),
                   ("state", "=", "posted")]

    limit = min(args.get("limit", 20), 100)
    records = client.search_read("account.move", domain, fields=_MOVE_READ_FIELDS,
                                  limit=limit, order="invoice_date desc, id desc")
    total = client.search_count("account.move", domain)
    logger.info(f"_get_invoices: {len(records)}/{total}")
    return {"moves": records, "total": total, "returned": len(records)}


async def _get_invoice_lines(args: dict, client) -> dict:
    move_id = args.get("move_id")
    if not move_id:
        return {"error": "move_id is required"}
    lines = client.search_read("account.move.line", [("move_id", "=", move_id)],
                                fields=_MOVE_LINE_READ_FIELDS, limit=200)
    return {"lines": lines, "move_id": move_id, "count": len(lines)}


async def _get_payments(args: dict, client) -> dict:
    domain = []
    if args.get("payment_type"):
        domain.append(("payment_type", "=", args["payment_type"]))
    if args.get("state"):
        domain.append(("state", "=", args["state"]))
    if args.get("journal"):
        domain.append(("journal_id.name", "ilike", args["journal"]))
    if args.get("search"):
        domain += ["|", ("partner_id.name", "ilike", args["search"]),
                   ("name", "ilike", args["search"])]
    if args.get("date_from"):
        domain.append(("date", ">=", args["date_from"]))
    if args.get("date_to"):
        domain.append(("date", "<=", args["date_to"]))
    limit = min(args.get("limit", 20), 100)
    records = client.search_read("account.payment", domain, fields=_PAYMENT_READ_FIELDS,
                                  limit=limit, order="date desc, id desc")
    total = client.search_count("account.payment", domain)
    return {"payments": records, "total": total, "returned": len(records)}


async def _get_batch_payments(args: dict, client) -> dict:
    domain = []
    if args.get("state"):
        domain.append(("state", "=", args["state"]))
    try:
        records = client.search_read(
            "account.batch.payment", domain,
            fields=["name", "state", "journal_id", "date", "payment_method_id",
                    "payment_ids", "amount", "currency_id"],
            limit=min(args.get("limit", 20), 100), order="date desc")
        total = client.search_count("account.batch.payment", domain)
        return {"batch_payments": records, "total": total, "returned": len(records)}
    except Exception as e:
        return {"batch_payments": [], "total": 0, "note": f"account.batch.payment not available: {e}"}


async def _get_bank_statements(args: dict, client) -> dict:
    domain = []
    if args.get("journal"):
        domain.append(("journal_id.name", "ilike", args["journal"]))
    if args.get("state"):
        domain.append(("state", "=", args["state"]))
    if args.get("date_from"):
        domain.append(("date", ">=", args["date_from"]))
    if args.get("date_to"):
        domain.append(("date", "<=", args["date_to"]))
    limit = min(args.get("limit", 20), 100)
    records = client.search_read("account.bank.statement", domain,
                                  fields=_BANK_STMT_READ_FIELDS, limit=limit, order="date desc")
    total = client.search_count("account.bank.statement", domain)
    return {"bank_statements": records, "total": total, "returned": len(records)}


async def _get_bank_statement_lines(args: dict, client) -> dict:
    domain = []
    if args.get("statement_id"):
        domain.append(("statement_id", "=", args["statement_id"]))
    if args.get("reconciled") is not None:
        domain.append(("is_reconciled", "=", args["reconciled"]))
    limit = min(args.get("limit", 50), 200)
    records = client.search_read("account.bank.statement.line", domain,
                                  fields=_BANK_STMT_LINE_READ_FIELDS, limit=limit, order="date desc")
    total = client.search_count("account.bank.statement.line", domain)
    return {"statement_lines": records, "total": total, "returned": len(records)}


async def _get_reconcile_models(args: dict, client) -> dict:
    domain = []
    if args.get("rule_type"):
        domain.append(("rule_type", "=", args["rule_type"]))
    records = client.search_read(
        "account.reconcile.model", domain,
        fields=["name", "rule_type", "auto_reconcile", "matching_order",
                "past_months_limit", "company_id", "line_ids"],
        limit=100, order="name asc")
    return {"reconcile_models": records, "count": len(records)}


async def _get_chart_of_accounts(args: dict, client) -> dict:
    domain = []
    if args.get("search"):
        domain += ["|", ("name", "ilike", args["search"]), ("code", "ilike", args["search"])]
    if args.get("account_type"):
        domain.append(("account_type", "=", args["account_type"]))
    if args.get("group_id"):
        domain.append(("group_id", "=", args["group_id"]))
    active = args.get("active", True)
    if active is not None:
        domain.append(("deprecated", "=", not active))
    limit = min(args.get("limit", 50), 200)
    records = client.search_read("account.account", domain, fields=_ACCOUNT_READ_FIELDS,
                                  limit=limit, order="code asc")
    total = client.search_count("account.account", domain)
    return {"accounts": records, "total": total, "returned": len(records)}


async def _get_account_groups(args: dict, client) -> dict:
    domain = []
    if args.get("search"):
        domain += ["|", ("name", "ilike", args["search"]),
                   ("code_prefix_start", "ilike", args["search"])]
    records = client.search_read(
        "account.group", domain,
        fields=["name", "code_prefix_start", "code_prefix_end", "parent_id", "company_id"],
        limit=100, order="code_prefix_start asc")
    return {"account_groups": records, "count": len(records)}


async def _get_journals(args: dict, client) -> dict:
    domain = []
    if args.get("journal_type"):
        domain.append(("type", "=", args["journal_type"]))
    if args.get("search"):
        domain += ["|", ("name", "ilike", args["search"]), ("code", "ilike", args["search"])]
    records = client.search_read("account.journal", domain, fields=_JOURNAL_READ_FIELDS,
                                  limit=100, order="sequence asc, name asc")
    return {"journals": records, "count": len(records)}


async def _get_taxes(args: dict, client) -> dict:
    domain = []
    if args.get("type_tax_use"):
        domain.append(("type_tax_use", "=", args["type_tax_use"]))
    if args.get("search"):
        domain.append(("name", "ilike", args["search"]))
    active = args.get("active", True)
    if active is not None:
        domain.append(("active", "=", active))
    records = client.search_read("account.tax", domain, fields=_TAX_READ_FIELDS,
                                  limit=100, order="name asc")
    result = {"taxes": records, "count": len(records)}
    if args.get("include_groups"):
        groups = client.search_read(
            "account.tax.group", [],
            fields=["name", "sequence", "tax_payable_account_id",
                    "tax_receivable_account_id", "company_id"],
            limit=50, order="sequence asc")
        result["tax_groups"] = groups
    return result


async def _get_fiscal_positions(args: dict, client) -> dict:
    domain = []
    if args.get("search"):
        domain.append(("name", "ilike", args["search"]))
    records = client.search_read("account.fiscal.position", domain,
                                  fields=_FISCAL_POS_READ_FIELDS, limit=50, order="name asc")
    result = {"fiscal_positions": records, "count": len(records)}
    if args.get("include_mappings", True) and records:
        fp_ids = [r["id"] for r in records]
        mappings = client.search_read(
            "account.fiscal.position.tax",
            [("position_id", "in", fp_ids)],
            fields=["position_id", "tax_src_id", "tax_dest_id"],
            limit=500)
        by_fp = {}
        for m in mappings:
            fp_id = m["position_id"][0] if isinstance(m["position_id"], list) else m["position_id"]
            by_fp.setdefault(fp_id, []).append(m)
        for r in records:
            r["tax_mappings"] = by_fp.get(r["id"], [])
    return result


async def _get_payment_terms(args: dict, client) -> dict:
    domain = []
    if args.get("search"):
        domain.append(("name", "ilike", args["search"]))
    records = client.search_read("account.payment.term", domain,
                                  fields=_PAYMENT_TERM_READ_FIELDS, limit=50, order="name asc")
    return {"payment_terms": records, "count": len(records)}


async def _get_analytic(args: dict, client) -> dict:
    fetch = args.get("fetch", "accounts")
    limit = min(args.get("limit", 50), 200)

    if fetch == "plans":
        try:
            domain = []
            if args.get("search"):
                domain.append(("name", "ilike", args["search"]))
            records = client.search_read(
                "account.analytic.plan", domain,
                fields=["name", "code", "parent_id", "color", "company_id",
                        "default_applicability"],
                limit=limit, order="name asc")
            return {"analytic_plans": records, "count": len(records)}
        except Exception as e:
            return {"analytic_plans": [], "note": f"account.analytic.plan: {e}"}

    elif fetch == "lines":
        try:
            domain = []
            if args.get("search"):
                domain.append(("name", "ilike", args["search"]))
            if args.get("date_from"):
                domain.append(("date", ">=", args["date_from"]))
            if args.get("date_to"):
                domain.append(("date", "<=", args["date_to"]))
            records = client.search_read("account.analytic.line", domain,
                                          fields=_ANALYTIC_LINE_READ_FIELDS,
                                          limit=limit, order="date desc")
            total = client.search_count("account.analytic.line", domain)
            return {"analytic_lines": records, "total": total, "returned": len(records)}
        except Exception as e:
            return {"analytic_lines": [], "note": f"account.analytic.line: {e}"}

    else:  # accounts
        try:
            domain = []
            if args.get("search"):
                domain += ["|", ("name", "ilike", args["search"]),
                           ("code", "ilike", args["search"])]
            if args.get("plan_id"):
                domain.append(("plan_id", "=", args["plan_id"]))
            records = client.search_read("account.analytic.account", domain,
                                          fields=_ANALYTIC_ACCOUNT_READ_FIELDS,
                                          limit=limit, order="name asc")
            total = client.search_count("account.analytic.account", domain)
            return {"analytic_accounts": records, "total": total, "returned": len(records)}
        except Exception as e:
            return {"analytic_accounts": [], "note": f"account.analytic.account: {e}"}


async def _get_assets(args: dict, client) -> dict:
    fetch = args.get("fetch", "assets")
    limit = min(args.get("limit", 20), 100)

    if fetch == "categories":
        try:
            records = client.search_read(
                "account.asset.category", [],
                fields=["name", "account_asset_id", "account_depreciation_id",
                        "account_depreciation_expense_id", "journal_id",
                        "method", "method_number", "method_period", "company_id"],
                limit=50, order="name asc")
            return {"asset_categories": records, "count": len(records)}
        except Exception as e:
            try:
                # Odoo 17+ may use account.asset as model too
                records = client.search_read(
                    "account.asset",
                    [("asset_type", "=", "purchase"), ("parent_id", "=", False)],
                    fields=["name", "asset_type"], limit=50, order="name asc")
                return {"asset_categories": records,
                        "note": "Using account.asset as model (Odoo 17+)"}
            except Exception as e2:
                return {"asset_categories": [], "note": str(e2)}
    else:
        domain = []
        if args.get("state"):
            domain.append(("state", "=", args["state"]))
        if args.get("search"):
            domain.append(("name", "ilike", args["search"]))
        records = client.search_read("account.asset", domain, fields=_ASSET_READ_FIELDS,
                                      limit=limit, order="date desc")
        total = client.search_count("account.asset", domain)
        return {"assets": records, "total": total, "returned": len(records)}


async def _get_deferred(args: dict, client) -> dict:
    deferred_type = args.get("deferred_type", "revenue")
    model = ("account.deferred.revenue" if deferred_type == "revenue"
             else "account.deferred.expense")
    domain = []
    if args.get("state"):
        domain.append(("state", "=", args["state"]))
    limit = min(args.get("limit", 20), 100)
    try:
        records = client.search_read(
            model, domain,
            fields=["name", "state", "date_start", "date_end", "amount_total",
                    "move_ids", "account_id", "journal_id", "company_id"],
            limit=limit, order="date_start desc")
        total = client.search_count(model, domain)
        key = "deferred_revenue" if deferred_type == "revenue" else "deferred_expenses"
        return {key: records, "total": total, "returned": len(records)}
    except Exception as e:
        key = "deferred_revenue" if deferred_type == "revenue" else "deferred_expenses"
        return {key: [], "note": f"{model} may not be installed: {e}"}


async def _get_budgets(args: dict, client) -> dict:
    fetch = args.get("fetch", "budgets")
    limit = min(args.get("limit", 20), 100)

    if fetch == "positions":
        try:
            records = client.search_read("account.budget.post", [],
                                          fields=["name", "account_ids", "company_id"],
                                          limit=50, order="name asc")
            return {"budgetary_positions": records, "count": len(records)}
        except Exception as e:
            return {"budgetary_positions": [], "note": f"account.budget.post: {e}"}

    elif fetch == "lines":
        try:
            domain = []
            if args.get("budget_id"):
                domain.append(("crossovered_budget_id", "=", args["budget_id"]))
            if args.get("date_from"):
                domain.append(("date_from", ">=", args["date_from"]))
            if args.get("date_to"):
                domain.append(("date_to", "<=", args["date_to"]))
            records = client.search_read("crossovered.budget.lines", domain,
                                          fields=_BUDGET_LINE_READ_FIELDS, limit=limit)
            total = client.search_count("crossovered.budget.lines", domain)
            return {"budget_lines": records, "total": total, "returned": len(records)}
        except Exception as e:
            return {"budget_lines": [], "note": f"crossovered.budget.lines: {e}"}

    else:  # budgets
        try:
            domain = []
            if args.get("state"):
                domain.append(("state", "=", args["state"]))
            records = client.search_read("crossovered.budget", domain,
                                          fields=_BUDGET_READ_FIELDS,
                                          limit=limit, order="date_from desc")
            total = client.search_count("crossovered.budget", domain)
            return {"budgets": records, "total": total, "returned": len(records)}
        except Exception as e:
            return {"budgets": [], "note": f"crossovered.budget: {e}"}


async def _get_currencies(args: dict, client) -> dict:
    domain = []
    if args.get("active_only", True):
        domain.append(("active", "=", True))
    if args.get("currency_code"):
        domain.append(("name", "=", args["currency_code"].upper()))
    records = client.search_read("res.currency", domain, fields=_CURRENCY_READ_FIELDS,
                                  limit=100, order="name asc")
    result = {"currencies": records, "count": len(records)}
    if args.get("include_rates") and records:
        cids = [r["id"] for r in records]
        rates = client.search_read(
            "res.currency.rate", [("currency_id", "in", cids)],
            fields=["currency_id", "name", "rate", "company_id"],
            limit=500, order="name desc")
        rate_map = {}
        for rate in rates:
            cid = rate["currency_id"][0] if isinstance(rate["currency_id"], list) else rate["currency_id"]
            if cid not in rate_map:
                rate_map[cid] = rate
        for c in records:
            c["latest_rate"] = rate_map.get(c["id"])
        result["currencies"] = records
    return result


async def _get_stats(client) -> dict:
    from datetime import date
    today = date.today().isoformat()
    first_of_month = date.today().replace(day=1).isoformat()

    rev = client.search_read("account.move",
                              [("move_type", "=", "out_invoice"), ("state", "=", "posted")],
                              fields=["amount_total"], limit=1000)
    total_revenue = sum(r.get("amount_total", 0) for r in rev)

    ar = client.search_read("account.move",
                             [("move_type", "=", "out_invoice"), ("state", "=", "posted"),
                              ("payment_state", "in", ["not_paid", "partial"])],
                             fields=["amount_residual"], limit=1000)
    total_receivables = sum(r.get("amount_residual", 0) for r in ar)

    ap = client.search_read("account.move",
                             [("move_type", "=", "in_invoice"), ("state", "=", "posted"),
                              ("payment_state", "in", ["not_paid", "partial"])],
                             fields=["amount_residual"], limit=1000)
    total_payables = sum(r.get("amount_residual", 0) for r in ap)

    overdue = client.search_read("account.move",
                                  [("move_type", "=", "out_invoice"), ("state", "=", "posted"),
                                   ("payment_state", "in", ["not_paid", "partial"]),
                                   ("invoice_date_due", "<", today)],
                                  fields=["amount_residual"], limit=500)
    overdue_amount = sum(r.get("amount_residual", 0) for r in overdue)

    payments_month = client.search_read("account.payment",
                                         [("state", "=", "posted"), ("date", ">=", first_of_month)],
                                         fields=["amount"], limit=1000)
    payments_total = sum(p.get("amount", 0) for p in payments_month)

    draft_count = client.search_count("account.move",
                                       [("move_type", "in", ["out_invoice", "in_invoice"]),
                                        ("state", "=", "draft")])
    total_invoices = client.search_count("account.move",
                                          [("move_type", "=", "out_invoice"), ("state", "=", "posted")])
    total_bills = client.search_count("account.move",
                                       [("move_type", "=", "in_invoice"), ("state", "=", "posted")])

    return {
        "total_revenue": round(total_revenue, 2),
        "total_outstanding_receivables": round(total_receivables, 2),
        "total_outstanding_payables": round(total_payables, 2),
        "overdue_invoices_count": len(overdue),
        "overdue_invoices_amount": round(overdue_amount, 2),
        "payments_this_month": round(payments_total, 2),
        "draft_documents_count": draft_count,
        "total_posted_invoices": total_invoices,
        "total_posted_bills": total_bills,
    }


# ══════════════════════════════════════════════════════════════════════════════
# WRITE / CRUD HANDLERS
# ══════════════════════════════════════════════════════════════════════════════

def _resolve_partner(client, partner_name, partner_id=None):
    if partner_id:
        return partner_id
    if not partner_name:
        return None
    partners = client.search_read("res.partner", [("name", "ilike", partner_name)],
                                   fields=["id", "name"], limit=1)
    if not partners:
        raise ValueError(f"Partner \'{partner_name}\' not found in Odoo")
    return partners[0]["id"]


def _resolve_journal(client, journal_name=None, journal_id=None, journal_type=None):
    if journal_id:
        return journal_id
    domain = []
    if journal_name:
        domain.append(("name", "ilike", journal_name))
    if journal_type:
        domain.append(("type", "=", journal_type))
    journals = client.search_read("account.journal", domain, fields=["id", "name", "type"], limit=1)
    if not journals:
        raise ValueError(f"Journal \'{journal_name or journal_type}\' not found")
    return journals[0]["id"]


async def _create_invoice(args: dict, client) -> dict:
    move_type = args.get("move_type", "out_invoice")
    logger.info(f"➕ CREATE INVOICE move_type={move_type}")
    vals = {"move_type": move_type}
    partner_id = _resolve_partner(client, args.get("partner_name"), args.get("partner_id"))
    if partner_id:
        vals["partner_id"] = partner_id
    for f in ["invoice_date", "invoice_date_due", "ref", "narration", "currency_id"]:
        if args.get(f):
            vals[f] = args[f]
    if args.get("journal_id"):
        vals["journal_id"] = args["journal_id"]
    if args.get("payment_term_id"):
        vals["invoice_payment_term_id"] = args["payment_term_id"]
    line_cmds = []
    for line in args.get("lines", []):
        lv = {"name": line.get("name", "/"),
               "quantity": line.get("quantity", 1),
               "price_unit": line.get("price_unit", 0)}
        if line.get("account_id"):
            lv["account_id"] = line["account_id"]
        if line.get("tax_ids"):
            lv["tax_ids"] = [(6, 0, line["tax_ids"])]
        if line.get("analytic_distribution"):
            lv["analytic_distribution"] = line["analytic_distribution"]
        line_cmds.append((0, 0, lv))
    if line_cmds:
        vals["invoice_line_ids"] = line_cmds
    new_id = client.create_record("account.move", vals)
    logger.info(f"✅ Invoice created ID={new_id}")
    created = client.search_read("account.move", [("id", "=", new_id)],
                                  fields=_MOVE_READ_FIELDS, limit=1)
    return {"success": True, "message": f"Invoice created (ID: {new_id}, state: draft)",
            "move_id": new_id, "move": created[0] if created else {"id": new_id},
            "note": "Use accounting_post_invoice to confirm/post it."}


async def _update_invoice(args: dict, client) -> dict:
    move_id = args.get("move_id")
    if not move_id:
        return {"error": "move_id is required"}
    writable = ["ref", "invoice_date", "invoice_date_due", "narration"]
    vals = {k: args[k] for k in writable if args.get(k) is not None}
    if args.get("payment_term_id"):
        vals["invoice_payment_term_id"] = args["payment_term_id"]
    if not vals:
        return {"error": "No fields to update"}
    move = client.search_read("account.move", [("id", "=", move_id)],
                               fields=["state", "name"], limit=1)
    if not move:
        return {"error": f"Move {move_id} not found"}
    if move[0]["state"] != "draft":
        return {"error": "Cannot update a posted move. Reset to draft first."}
    client.write_record("account.move", [move_id], vals)
    updated = client.search_read("account.move", [("id", "=", move_id)],
                                  fields=_MOVE_READ_FIELDS, limit=1)
    return {"success": True, "message": f"Invoice {move[0]["name"]} updated",
            "move_id": move_id, "move": updated[0] if updated else {}}


async def _post_invoice(args: dict, client) -> dict:
    move_id = args.get("move_id")
    if not move_id:
        return {"error": "move_id is required"}
    logger.info(f"✅ POST move_id={move_id}")
    client._execute("account.move", "action_post", [move_id])
    posted = client.search_read("account.move", [("id", "=", move_id)],
                                 fields=["name", "state", "payment_state", "amount_total", "move_type"],
                                 limit=1)
    rec = posted[0] if posted else {}
    return {"success": True, "message": f"Move \'{rec.get("name")}\' posted",
            "move_id": move_id, "state": rec.get("state"),
            "name": rec.get("name"), "amount_total": rec.get("amount_total")}


async def _reset_to_draft(args: dict, client) -> dict:
    move_id = args.get("move_id")
    if not move_id:
        return {"error": "move_id is required"}
    client._execute("account.move", "button_draft", [move_id])
    updated = client.search_read("account.move", [("id", "=", move_id)],
                                  fields=["name", "state"], limit=1)
    rec = updated[0] if updated else {}
    return {"success": True, "message": f"Move \'{rec.get("name")}\' reset to draft",
            "move_id": move_id, "state": rec.get("state")}


async def _cancel_invoice(args: dict, client) -> dict:
    move_id = args.get("move_id")
    if not move_id:
        return {"error": "move_id is required"}
    move = client.search_read("account.move", [("id", "=", move_id)],
                               fields=["name", "state"], limit=1)
    if not move:
        return {"error": f"Move {move_id} not found"}
    if move[0]["state"] == "posted":
        return {"error": "Cannot cancel a posted move. Use accounting_reverse_invoice instead."}
    client._execute("account.move", "button_cancel", [move_id])
    return {"success": True, "message": f"Move \'{move[0]["name"]}\' cancelled", "move_id": move_id}


async def _register_payment(args: dict, client) -> dict:
    move_id = args.get("move_id")
    if not move_id:
        return {"error": "move_id is required"}
    move = client.search_read("account.move", [("id", "=", move_id)],
                               fields=["name", "move_type", "state", "amount_residual",
                                       "partner_id", "currency_id"],
                               limit=1)
    if not move:
        return {"error": f"Invoice {move_id} not found"}
    move = move[0]
    if move["state"] != "posted":
        return {"error": f"Invoice must be posted. Current state: {move['state']}"}

    journal_id = args.get("journal_id")
    if not journal_id and args.get("journal_name"):
        journal_id = _resolve_journal(client, args["journal_name"])
    if not journal_id:
        banks = client.search_read("account.journal", [("type", "in", ["bank", "cash"])],
                                    fields=["id", "name"], limit=1)
        if not banks:
            return {"error": "No bank/cash journal found. Provide journal_id."}
        journal_id = banks[0]["id"]

    from datetime import date
    payment_date = args.get("payment_date", date.today().isoformat())
    amount = args.get("amount", move.get("amount_residual", 0))
    memo = args.get("memo", move.get("name", ""))

    try:
        wizard_id = client.create_record("account.payment.register", {
            "payment_date": payment_date,
            "journal_id": journal_id,
            "amount": amount,
            "communication": memo,
            "line_ids": [(6, 0, [])],
        })
        client._execute("account.payment.register", "action_create_payments", [wizard_id])
    except Exception as e:
        logger.warning(f"Wizard failed ({e}), trying direct payment")
        move_type = move.get("move_type", "out_invoice")
        payment_type = "inbound" if move_type in ["out_invoice", "out_refund"] else "outbound"
        partner_type = "customer" if move_type in ["out_invoice", "out_refund"] else "supplier"
        partner_id = move["partner_id"][0] if isinstance(move["partner_id"], list) else move.get("partner_id")
        pay_id = client.create_record("account.payment", {
            "payment_type": payment_type, "partner_type": partner_type,
            "partner_id": partner_id, "amount": amount, "date": payment_date,
            "journal_id": journal_id, "memo": memo,
        })
        client._execute("account.payment", "action_post", [pay_id])

    updated = client.search_read("account.move", [("id", "=", move_id)],
                                  fields=["name", "payment_state", "amount_residual"], limit=1)
    rec = updated[0] if updated else {}
    return {"success": True, "message": f"Payment registered for \'{move["name"]}\'",
            "move_id": move_id, "payment_state": rec.get("payment_state"),
            "amount_paid": amount, "amount_residual": rec.get("amount_residual")}


async def _create_journal_entry(args: dict, client) -> dict:
    logger.info("📒 CREATE JOURNAL ENTRY")
    journal_id = args.get("journal_id")
    if not journal_id:
        journal_id = _resolve_journal(client, args.get("journal_name"), journal_type="general")
    from datetime import date
    vals = {"move_type": "entry", "journal_id": journal_id,
            "date": args.get("date", date.today().isoformat()),
            "ref": args.get("ref", "")}
    line_cmds = []
    for line in args.get("lines", []):
        account_id = line.get("account_id")
        if not account_id and line.get("account_code"):
            accts = client.search_read("account.account", [("code", "=", line["account_code"])],
                                        fields=["id"], limit=1)
            if accts:
                account_id = accts[0]["id"]
            else:
                return {"error": f"Account code \'{line["account_code"]}\' not found"}
        if not account_id:
            return {"error": "Each line must have account_id or account_code"}
        lv = {"account_id": account_id, "name": line.get("name", ""),
               "debit": line.get("debit", 0), "credit": line.get("credit", 0)}
        if line.get("partner_id"):
            lv["partner_id"] = line["partner_id"]
        if line.get("analytic_distribution"):
            lv["analytic_distribution"] = line["analytic_distribution"]
        line_cmds.append((0, 0, lv))
    if line_cmds:
        vals["line_ids"] = line_cmds
    new_id = client.create_record("account.move", vals)
    logger.info(f"✅ Journal entry created ID={new_id}")
    created = client.search_read("account.move", [("id", "=", new_id)],
                                  fields=_MOVE_READ_FIELDS, limit=1)
    return {"success": True, "message": f"Journal entry created (ID: {new_id}, draft)",
            "move_id": new_id, "move": created[0] if created else {"id": new_id},
            "note": "Use accounting_post_invoice to post it."}


async def _create_payment(args: dict, client) -> dict:
    if not args.get("payment_type") or not args.get("amount"):
        return {"error": "payment_type and amount are required"}
    vals = {"payment_type": args["payment_type"],
            "partner_type": args.get("partner_type", "customer"),
            "amount": args["amount"]}
    partner_id = _resolve_partner(client, args.get("partner_name"), args.get("partner_id"))
    if partner_id:
        vals["partner_id"] = partner_id
    from datetime import date
    vals["date"] = args.get("date", date.today().isoformat())
    journal_id = args.get("journal_id")
    if not journal_id and args.get("journal_name"):
        journal_id = _resolve_journal(client, args["journal_name"])
    if journal_id:
        vals["journal_id"] = journal_id
    if args.get("currency_id"):
        vals["currency_id"] = args["currency_id"]
    if args.get("memo"):
        vals["memo"] = args["memo"]
    new_id = client.create_record("account.payment", vals)
    client._execute("account.payment", "action_post", [new_id])
    created = client.search_read("account.payment", [("id", "=", new_id)],
                                  fields=_PAYMENT_READ_FIELDS, limit=1)
    return {"success": True, "message": f"Payment created and posted (ID: {new_id})",
            "payment_id": new_id, "payment": created[0] if created else {"id": new_id}}


async def _create_account(args: dict, client) -> dict:
    if not all([args.get("code"), args.get("name"), args.get("account_type")]):
        return {"error": "code, name, and account_type are required"}
    vals = {"code": args["code"], "name": args["name"], "account_type": args["account_type"]}
    for f in ["currency_id", "group_id", "reconcile"]:
        if args.get(f) is not None:
            vals[f] = args[f]
    if args.get("tag_ids"):
        vals["tag_ids"] = [(6, 0, args["tag_ids"])]
    new_id = client.create_record("account.account", vals)
    created = client.search_read("account.account", [("id", "=", new_id)],
                                  fields=_ACCOUNT_READ_FIELDS, limit=1)
    return {"success": True, "message": f"Account \'{args["code"]} {args["name"]}\' created (ID: {new_id})",
            "account_id": new_id, "account": created[0] if created else {"id": new_id}}


async def _create_asset(args: dict, client) -> dict:
    if not args.get("name") or args.get("original_value") is None:
        return {"error": "name and original_value are required"}
    from datetime import date
    vals = {"name": args["name"], "original_value": args["original_value"],
            "asset_type": args.get("asset_type", "purchase"),
            "method": args.get("method", "linear"),
            "date": args.get("date", date.today().isoformat())}
    for f in ["account_asset_id", "account_depreciation_id",
              "account_depreciation_expense_id", "journal_id",
              "method_number", "method_period", "model_id"]:
        if args.get(f):
            vals[f] = args[f]
    new_id = client.create_record("account.asset", vals)
    created = client.search_read("account.asset", [("id", "=", new_id)],
                                  fields=_ASSET_READ_FIELDS, limit=1)
    return {"success": True, "message": f"Asset \'{args["name"]}\' created (ID: {new_id}). Run compute_depreciation next.",
            "asset_id": new_id, "asset": created[0] if created else {"id": new_id}}


async def _compute_asset_depreciation(args: dict, client) -> dict:
    asset_id = args.get("asset_id")
    if not asset_id:
        return {"error": "asset_id is required"}
    client._execute("account.asset", "compute_depreciation_board", [asset_id])
    asset = client.search_read("account.asset", [("id", "=", asset_id)],
                                fields=["name", "state", "depreciation_move_ids",
                                        "book_value", "value_residual"], limit=1)
    rec = asset[0] if asset else {}
    return {"success": True, "message": f"Depreciation board computed for \'{rec.get("name")}\'",
            "asset_id": asset_id,
            "depreciation_entries": len(rec.get("depreciation_move_ids", [])),
            "book_value": rec.get("book_value"), "value_residual": rec.get("value_residual")}


async def _reconcile_bank_line(args: dict, client) -> dict:
    stmt_line_id = args.get("statement_line_id")
    if not stmt_line_id:
        return {"error": "statement_line_id is required"}
    move_line_ids = args.get("move_line_ids", [])
    try:
        client._execute("account.bank.statement.line", "reconcile",
                         [stmt_line_id],
                         {"lines_vals_list": [{"id": mid} for mid in move_line_ids]})
    except Exception as e:
        try:
            client._execute("account.bank.statement.line", "process_reconciliation",
                             [stmt_line_id],
                             {"counterpart_aml_dicts": [
                                 {"move_line": mid, "credit": 0, "debit": 0, "name": "/"} for mid in move_line_ids
                             ]})
        except Exception as e2:
            return {"error": f"Reconciliation failed: {e2}"}
    updated = client.search_read("account.bank.statement.line", [("id", "=", stmt_line_id)],
                                  fields=["payment_ref", "amount", "is_reconciled", "move_id"], limit=1)
    rec = updated[0] if updated else {}
    return {"success": True, "message": f"Bank line {stmt_line_id} reconciled",
            "statement_line_id": stmt_line_id, "is_reconciled": rec.get("is_reconciled")}


async def _reverse_invoice(args: dict, client) -> dict:
    move_id = args.get("move_id")
    if not move_id:
        return {"error": "move_id is required"}
    from datetime import date
    reversal_date = args.get("date", date.today().isoformat())
    reason = args.get("reason", "Reversal")
    refund_method = args.get("refund_method", "refund")
    try:
        wizard_id = client.create_record("account.move.reversal", {
            "move_ids": [(6, 0, [move_id])],
            "date": reversal_date, "reason": reason, "refund_method": refund_method,
        })
        client._execute("account.move.reversal", "reverse_moves", [wizard_id])
    except Exception as e:
        try:
            client._execute("account.move", "_reverse_moves", [move_id],
                             {"default_values_list": [{"date": reversal_date, "ref": reason}],
                              "cancel": (refund_method == "cancel")})
        except Exception as e2:
            return {"error": f"Reversal failed: {e2}"}
    updated = client.search_read("account.move", [("id", "=", move_id)],
                                  fields=["name", "state", "payment_state", "reversal_move_id"], limit=1)
    rec = updated[0] if updated else {}
    return {"success": True, "message": f"Reversal created for \'{rec.get("name")}\'",
            "original_move_id": move_id, "original_state": rec.get("state"),
            "note": "Refresh Odoo to see the credit note."}
