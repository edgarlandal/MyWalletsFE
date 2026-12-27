export interface paths {
    "/api/v1/auth/register": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Register */
        post: operations["register_api_v1_auth_register_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/login": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Login */
        post: operations["login_api_v1_auth_login_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/logout": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Logout */
        post: operations["logout_api_v1_auth_logout_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/me": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Me */
        get: operations["me_api_v1_auth_me_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/change-password": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Change Password */
        post: operations["change_password_api_v1_auth_change_password_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/accounts": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** List Accounts */
        get: operations["list_accounts_api_v1_accounts_get"];
        put?: never;
        /** Create Account */
        post: operations["create_account_api_v1_accounts_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/accounts/{account_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /** Update Account */
        patch: operations["update_account_api_v1_accounts__account_id__patch"];
        trace?: never;
    };
    "/api/v1/accounts/{account_id}/yield": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Account Yield */
        get: operations["account_yield_api_v1_accounts__account_id__yield_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/accounts/{account_id}/balance-adjustments": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Balance Adjustment */
        post: operations["balance_adjustment_api_v1_accounts__account_id__balance_adjustments_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/transactions": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** List Transactions */
        get: operations["list_transactions_api_v1_transactions_get"];
        put?: never;
        /** Create Transaction */
        post: operations["create_transaction_api_v1_transactions_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/dashboard/summary": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Dashboard */
        get: operations["dashboard_api_v1_dashboard_summary_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/cards": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** List Cards */
        get: operations["list_cards_api_v1_cards_get"];
        put?: never;
        /** Create */
        post: operations["create_api_v1_cards_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/cards/{card_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Get */
        get: operations["get_api_v1_cards__card_id__get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /** Update */
        patch: operations["update_api_v1_cards__card_id__patch"];
        trace?: never;
    };
    "/api/v1/cards/{card_id}/archive": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Archive */
        post: operations["archive_api_v1_cards__card_id__archive_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/cards/{card_id}/cycles": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** List Cycles */
        get: operations["list_cycles_api_v1_cards__card_id__cycles_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/cards/{card_id}/cycles/current": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Current Cycle */
        get: operations["current_cycle_api_v1_cards__card_id__cycles_current_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/cards/{card_id}/payments": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** List Payments */
        get: operations["list_payments_api_v1_cards__card_id__payments_get"];
        put?: never;
        /** Register Payment */
        post: operations["register_payment_api_v1_cards__card_id__payments_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/cards/{card_id}/payments/{payment_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /** Update Payment */
        patch: operations["update_payment_api_v1_cards__card_id__payments__payment_id__patch"];
        trace?: never;
    };
    "/api/v1/cards/{card_id}/payments/{payment_id}/void": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Void Payment */
        post: operations["void_payment_api_v1_cards__card_id__payments__payment_id__void_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/cards/{card_id}/credit-balance/apply": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Apply Credit Balance */
        post: operations["apply_credit_balance_api_v1_cards__card_id__credit_balance_apply_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/cards/{card_id}/payment-calendar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Payment Calendar */
        get: operations["payment_calendar_api_v1_cards__card_id__payment_calendar_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/cards/{card_id}/reminder-settings": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Get Reminder Settings */
        get: operations["get_reminder_settings_api_v1_cards__card_id__reminder_settings_get"];
        /** Update Reminder Settings */
        put: operations["update_reminder_settings_api_v1_cards__card_id__reminder_settings_put"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/cards/{card_id}/cycles/{cycle_id}/statement": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /** Set Statement */
        put: operations["set_statement_api_v1_cards__card_id__cycles__cycle_id__statement_put"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/debts": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** List Debts */
        get: operations["list_debts_api_v1_debts_get"];
        put?: never;
        /** Create */
        post: operations["create_api_v1_debts_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/debts/summary": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Debts Summary
         * @description Resumen de tarjetas y préstamos activos (incluye tarjetas aunque viva en /debts).
         */
        get: operations["debts_summary_api_v1_debts_summary_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/debts/{debt_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Get */
        get: operations["get_api_v1_debts__debt_id__get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /** Update */
        patch: operations["update_api_v1_debts__debt_id__patch"];
        trace?: never;
    };
    "/api/v1/debts/{debt_id}/archive": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Archive */
        post: operations["archive_api_v1_debts__debt_id__archive_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/debts/{debt_id}/cycles": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** List Cycles */
        get: operations["list_cycles_api_v1_debts__debt_id__cycles_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/debts/{debt_id}/cycles/current": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Current Cycle */
        get: operations["current_cycle_api_v1_debts__debt_id__cycles_current_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/debts/{debt_id}/payments": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** List Payments */
        get: operations["list_payments_api_v1_debts__debt_id__payments_get"];
        put?: never;
        /** Register Payment */
        post: operations["register_payment_api_v1_debts__debt_id__payments_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/debts/{debt_id}/payments/{payment_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /** Update Payment */
        patch: operations["update_payment_api_v1_debts__debt_id__payments__payment_id__patch"];
        trace?: never;
    };
    "/api/v1/debts/{debt_id}/payments/{payment_id}/void": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Void Payment */
        post: operations["void_payment_api_v1_debts__debt_id__payments__payment_id__void_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/debts/{debt_id}/credit-balance/apply": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Apply Credit Balance */
        post: operations["apply_credit_balance_api_v1_debts__debt_id__credit_balance_apply_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/debts/{debt_id}/payment-calendar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Payment Calendar */
        get: operations["payment_calendar_api_v1_debts__debt_id__payment_calendar_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/debts/{debt_id}/reminder-settings": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Get Reminder Settings */
        get: operations["get_reminder_settings_api_v1_debts__debt_id__reminder_settings_get"];
        /** Update Reminder Settings */
        put: operations["update_reminder_settings_api_v1_debts__debt_id__reminder_settings_put"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/debts/{debt_id}/amortization": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Amortization */
        get: operations["amortization_api_v1_debts__debt_id__amortization_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/notifications": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** List Notifications */
        get: operations["list_notifications_api_v1_notifications_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/notifications/{notification_id}/read": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Mark Notification Read */
        post: operations["mark_notification_read_api_v1_notifications__notification_id__read_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/notifications/{notification_id}/snooze": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Snooze Notification */
        post: operations["snooze_notification_api_v1_notifications__notification_id__snooze_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/internal/notifications/generate": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Generate Notifications */
        post: operations["generate_notifications_api_v1_internal_notifications_generate_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/monthly-payments/plans/manual": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Create Manual Plan */
        post: operations["create_manual_plan_api_v1_monthly_payments_plans_manual_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/monthly-payments/plans/purchase": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Create Purchase Plan */
        post: operations["create_purchase_plan_api_v1_monthly_payments_plans_purchase_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/monthly-payments/plans/deferral": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Create Deferral Plan */
        post: operations["create_deferral_plan_api_v1_monthly_payments_plans_deferral_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/monthly-payments/plans": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** List Plans */
        get: operations["list_plans_api_v1_monthly_payments_plans_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/monthly-payments/plans/{plan_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Get Plan */
        get: operations["get_plan_api_v1_monthly_payments_plans__plan_id__get"];
        put?: never;
        post?: never;
        /** Cancel Plan */
        delete: operations["cancel_plan_api_v1_monthly_payments_plans__plan_id__delete"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/monthly-payments/installments/{installment_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /** Update Installment */
        patch: operations["update_installment_api_v1_monthly_payments_installments__installment_id__patch"];
        trace?: never;
    };
    "/api/v1/monthly-payments/installments/{installment_id}/payment": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Pay Installment
         * @description Registra aquí las mensualidades; el pago de ciclo de Deudas es para abonos sueltos. Usar ambos para la misma mensualidad descuenta dos veces.
         */
        post: operations["pay_installment_api_v1_monthly_payments_installments__installment_id__payment_post"];
        /** Unpay Installment */
        delete: operations["unpay_installment_api_v1_monthly_payments_installments__installment_id__payment_delete"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/monthly-payments/debts/{debt_id}/months/{month}/payment": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Pay Month
         * @description Registra aquí las mensualidades; el pago de ciclo de Deudas es para abonos sueltos. Usar ambos para la misma mensualidad descuenta dos veces.
         */
        post: operations["pay_month_api_v1_monthly_payments_debts__debt_id__months__month__payment_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/monthly-payments/calendar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Calendar */
        get: operations["calendar_api_v1_monthly_payments_calendar_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/receivables": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List Receivables
         * @description Registros y `total_pending`; el front lo resta de la deuda total.
         */
        get: operations["list_receivables_api_v1_receivables_get"];
        put?: never;
        /** Create Receivable */
        post: operations["create_receivable_api_v1_receivables_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/receivables/{receivable_id}/payments": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Register Payment */
        post: operations["register_payment_api_v1_receivables__receivable_id__payments_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/receivables/{receivable_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /** Delete Receivable */
        delete: operations["delete_receivable_api_v1_receivables__receivable_id__delete"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/health/live": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Liveness */
        get: operations["liveness_health_live_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/health/ready": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Readiness */
        get: operations["readiness_health_ready_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
}
export type webhooks = Record<string, never>;
export interface components {
    schemas: {
        /** AccountCreateRequest */
        AccountCreateRequest: {
            /** Name */
            name: string;
            /**
             * Product Type
             * @default checking
             */
            product_type: string;
            /**
             * Opening Balance
             * @default 0
             */
            opening_balance: number | string;
            /**
             * Annual Rate
             * @default 0
             */
            annual_rate: number | string;
            /**
             * Rate Type
             * @default nominal
             * @enum {string}
             */
            rate_type: "nominal" | "effective";
        };
        /** AccountResponse */
        AccountResponse: {
            /**
             * Id
             * Format: uuid
             */
            id: string;
            /** Name */
            name: string;
            /** Product Type */
            product_type: string;
            /** Currency */
            currency: string;
            /** Balance */
            balance: string;
            /** Annual Rate */
            annual_rate: string;
            /** Rate Type */
            rate_type: string;
            /** Is Archived */
            is_archived: boolean;
        };
        /**
         * AccountUpdateRequest
         * @description Editable account fields; balance changes use the reconciliation endpoint.
         */
        AccountUpdateRequest: {
            /** Name */
            name?: string | null;
            /** Product Type */
            product_type?: string | null;
            /** Annual Rate */
            annual_rate?: number | string | null;
            /** Rate Type */
            rate_type?: ("nominal" | "effective") | null;
            /** Is Archived */
            is_archived?: boolean | null;
        };
        /** AmortizationResponse */
        AmortizationResponse: {
            /** Items */
            items: components["schemas"]["AmortizationRowResponse"][];
            /** Missing */
            missing: string[];
            /** Assumptions */
            assumptions: string[];
        };
        /** AmortizationRowResponse */
        AmortizationRowResponse: {
            /** Number */
            number: number;
            /** Due Date */
            due_date: string | null;
            /** Payment */
            payment: string;
            /** Principal */
            principal: string;
            /** Interest */
            interest: string;
            /** Remaining Balance */
            remaining_balance: string;
        };
        /** BalanceAdjustmentRequest */
        BalanceAdjustmentRequest: {
            /** Balance */
            balance: number | string;
            /** Note */
            note: string;
        };
        /** CalendarDebtResponse */
        CalendarDebtResponse: {
            /**
             * Debt Id
             * Format: uuid
             */
            debt_id: string;
            /** Debt Name */
            debt_name: string;
            /** Total */
            total: string;
            /** Paid */
            paid: string;
            /** Entries */
            entries: components["schemas"]["CalendarEntryResponse"][];
        };
        /** CalendarEntryResponse */
        CalendarEntryResponse: {
            /**
             * Plan Id
             * Format: uuid
             */
            plan_id: string;
            /** Description */
            description: string;
            installment: components["schemas"]["InstallmentResponse"];
        };
        /** CalendarMonthResponse */
        CalendarMonthResponse: {
            /** Month */
            month: string;
            /** Total */
            total: string;
            /** Paid */
            paid: string;
            /** Pending */
            pending: string;
            /** Debts */
            debts: components["schemas"]["CalendarDebtResponse"][];
        };
        /**
         * CardCreateRequest
         * @description Alta de tarjeta de crédito: el tipo es fijo.
         */
        CardCreateRequest: {
            /** Name */
            name: string;
            /**
             * Kind
             * @default credit_card
             * @constant
             */
            kind: "credit_card";
            /** Revolving */
            revolving?: boolean | null;
            /** Issuer Name */
            issuer_name?: string | null;
            /** Last Four Digits */
            last_four_digits?: string | null;
            /**
             * Currency
             * @default MXN
             * @constant
             */
            currency: "MXN";
            /** Credit Limit */
            credit_limit?: number | string | null;
            /** Original Amount */
            original_amount?: number | string | null;
            /**
             * Current Balance
             * @default 0
             */
            current_balance: number | string;
            /**
             * Credit Balance
             * @default 0
             */
            credit_balance: number | string;
            /** Statement Day */
            statement_day?: number | null;
            /** Due Day */
            due_day?: number | null;
            /**
             * Timezone
             * @default America/Mexico_City
             */
            timezone: string;
            /** Ordinary Rate */
            ordinary_rate?: number | string | null;
            /** Ordinary Rate Unit */
            ordinary_rate_unit?: ("annual" | "monthly" | "daily") | null;
            /** Ordinary Rate Type */
            ordinary_rate_type?: ("nominal" | "effective") | null;
            /** Ordinary Rate Valid From */
            ordinary_rate_valid_from?: string | null;
            /** Late Rate */
            late_rate?: number | string | null;
            /** Late Rate Unit */
            late_rate_unit?: ("annual" | "monthly" | "daily") | null;
            /** Late Rate Type */
            late_rate_type?: ("nominal" | "effective") | null;
            /** Late Rate Valid From */
            late_rate_valid_from?: string | null;
            /** Cat */
            cat?: number | string | null;
            /** Term Months */
            term_months?: number | null;
            /** Amortization Method */
            amortization_method?: ("fixed_payment" | "straight_line") | null;
            /**
             * Monthly Payment
             * @default 0
             */
            monthly_payment: number | string;
            /**
             * Payments Made
             * @default 0
             */
            payments_made: number;
            /** Start Date */
            start_date?: string | null;
            /** Next Due Date */
            next_due_date?: string | null;
            /** Notes */
            notes?: string | null;
        };
        /** CardsSummaryResponse */
        CardsSummaryResponse: {
            /** Total Balance */
            total_balance: string;
            /** Total Credit Limit */
            total_credit_limit: string;
            /** Available Credit */
            available_credit: string;
            /** Utilization */
            utilization: string | null;
        };
        /** CreditBalanceApplyRequest */
        CreditBalanceApplyRequest: {
            /** Amount */
            amount: number | string;
        };
        /** CycleListResponse */
        CycleListResponse: {
            /** Items */
            items: components["schemas"]["CycleResponse"][];
        };
        /** CycleResponse */
        CycleResponse: {
            /**
             * Id
             * Format: uuid
             */
            id: string;
            /**
             * Statement Date
             * Format: date
             */
            statement_date: string;
            /**
             * Due Date
             * Format: date
             */
            due_date: string;
            /** Statement Balance */
            statement_balance: string | null;
            /** Minimum Payment */
            minimum_payment: string | null;
            /** No Interest Payment */
            no_interest_payment: string | null;
            /** Total Paid */
            total_paid: string;
            /** Remaining No Interest */
            remaining_no_interest: string | null;
            /** Overpaid Amount */
            overpaid_amount: string;
            /** Status */
            status: string;
        };
        /** DashboardResponse */
        DashboardResponse: {
            /** Currency */
            currency: string;
            /** Account Count */
            account_count: string;
            /** Cash Balance */
            cash_balance: string;
            /** Estimated Daily Yield */
            estimated_daily_yield: string;
        };
        /** DebtPageResponse */
        DebtPageResponse: {
            /** Items */
            items: components["schemas"]["DebtResponse"][];
            /** Next Cursor */
            next_cursor: string | null;
            /** Total */
            total: number;
        };
        /** DebtResponse */
        DebtResponse: {
            /**
             * Id
             * Format: uuid
             */
            id: string;
            /** Name */
            name: string;
            /** Kind */
            kind: string;
            /** Revolving */
            revolving: boolean;
            issuer: components["schemas"]["IssuerResponse"] | null;
            /** Last Four Digits */
            last_four_digits: string | null;
            /** Currency */
            currency: string;
            /** Credit Limit */
            credit_limit: string | null;
            /** Original Amount */
            original_amount: string | null;
            /** Current Balance */
            current_balance: string;
            /** Monthly Payment */
            monthly_payment: string;
            /** Available Credit */
            available_credit: string | null;
            /** Credit Utilization */
            credit_utilization: string | null;
            /** Credit Balance */
            credit_balance: string;
            /** Statement Day */
            statement_day: number | null;
            /** Due Day */
            due_day: number | null;
            /** Next Statement Date */
            next_statement_date: string | null;
            /** Next Due Date */
            next_due_date: string | null;
            /** Days Until Statement */
            days_until_statement: number | null;
            /** Days Until Due */
            days_until_due: number | null;
            current_cycle: components["schemas"]["CycleResponse"] | null;
            /** Status */
            status: string;
            /** Notes */
            notes: string | null;
            /**
             * Balance Origin
             * @default manual
             */
            balance_origin: string;
            /**
             * Last Manually Updated At
             * Format: date-time
             */
            last_manually_updated_at: string;
            /**
             * Created At
             * Format: date-time
             */
            created_at: string;
            /**
             * Updated At
             * Format: date-time
             */
            updated_at: string;
            /** Version */
            version: number;
        };
        /** DebtUpdateRequest */
        DebtUpdateRequest: {
            /** Name */
            name?: string | null;
            /** Issuer Name */
            issuer_name?: string | null;
            /** Last Four Digits */
            last_four_digits?: string | null;
            /** Credit Limit */
            credit_limit?: number | string | null;
            /** Original Amount */
            original_amount?: number | string | null;
            /** Current Balance */
            current_balance?: number | string | null;
            /** Monthly Payment */
            monthly_payment?: number | string | null;
            /** Statement Day */
            statement_day?: number | null;
            /** Due Day */
            due_day?: number | null;
            /** Notes */
            notes?: string | null;
            /** Ordinary Rate */
            ordinary_rate?: number | string | null;
            /** Ordinary Rate Unit */
            ordinary_rate_unit?: ("annual" | "monthly" | "daily") | null;
            /** Ordinary Rate Type */
            ordinary_rate_type?: ("nominal" | "effective") | null;
            /** Ordinary Rate Valid From */
            ordinary_rate_valid_from?: string | null;
            /** Term Months */
            term_months?: number | null;
            /** Amortization Method */
            amortization_method?: ("fixed_payment" | "straight_line") | null;
            /** Status */
            status?: ("active" | "settled") | null;
            /** Expected Version */
            expected_version?: number | null;
        };
        /** DebtsSummaryResponse */
        DebtsSummaryResponse: {
            /**
             * Currency
             * @default MXN
             * @constant
             */
            currency: "MXN";
            /**
             * As Of
             * Format: date
             */
            as_of: string;
            counts: components["schemas"]["SummaryCountsResponse"];
            /** Total Balance */
            total_balance: string;
            /** Credit Balance Total */
            credit_balance_total: string;
            cards: components["schemas"]["CardsSummaryResponse"];
            loans: components["schemas"]["LoansSummaryResponse"];
            this_period: components["schemas"]["PeriodSummaryResponse"];
            next_due: components["schemas"]["NextDueResponse"] | null;
            /** Upcoming */
            upcoming: components["schemas"]["UpcomingDueResponse"][];
        };
        /** DeferralPlanCreateRequest */
        DeferralPlanCreateRequest: {
            /**
             * Debt Id
             * Format: uuid
             */
            debt_id: string;
            /** Description */
            description: string;
            /** Principal */
            principal: number | string;
            /** Term Months */
            term_months: number;
            /**
             * Charge Type
             * @enum {string}
             */
            charge_type: "amount" | "percent";
            /** Charge Value */
            charge_value: number | string;
            /** First Month */
            first_month?: string | null;
        };
        /** GenerateNotificationsResponse */
        GenerateNotificationsResponse: {
            /** Created */
            created: number;
        };
        /** HTTPValidationError */
        HTTPValidationError: {
            /** Detail */
            detail?: components["schemas"]["ValidationError"][];
        };
        /** InstallmentPaymentRequest */
        InstallmentPaymentRequest: {
            /**
             * Paid On
             * Format: date
             */
            paid_on: string;
            /** Amount */
            amount?: number | string | null;
            /** Source Account Id */
            source_account_id?: string | null;
        };
        /** InstallmentResponse */
        InstallmentResponse: {
            /**
             * Id
             * Format: uuid
             */
            id: string;
            /** Number */
            number: number;
            /** Month */
            month: string;
            /** Amount */
            amount: string;
            /** Paid Amount */
            paid_amount: string;
            /** Overpaid Amount */
            overpaid_amount: string;
            /** Status */
            status: string;
            /** Paid On */
            paid_on: string | null;
            /** Source Account Id */
            source_account_id: string | null;
        };
        /** InstallmentUpdateRequest */
        InstallmentUpdateRequest: {
            /** Amount */
            amount: number | string;
            /**
             * Month
             * Format: date
             */
            month: string;
        };
        /** IssuerResponse */
        IssuerResponse: {
            /** Id */
            id: string;
            /** Name */
            name: string;
        };
        /**
         * LoanCreateRequest
         * @description Alta de préstamo o deuda no revolvente.
         */
        LoanCreateRequest: {
            /** Name */
            name: string;
            /**
             * Kind
             * @enum {string}
             */
            kind: "personal_loan" | "auto_loan" | "mortgage" | "other";
            /** Revolving */
            revolving?: boolean | null;
            /** Issuer Name */
            issuer_name?: string | null;
            /** Last Four Digits */
            last_four_digits?: string | null;
            /**
             * Currency
             * @default MXN
             * @constant
             */
            currency: "MXN";
            /** Credit Limit */
            credit_limit?: number | string | null;
            /** Original Amount */
            original_amount?: number | string | null;
            /**
             * Current Balance
             * @default 0
             */
            current_balance: number | string;
            /**
             * Credit Balance
             * @default 0
             */
            credit_balance: number | string;
            /** Statement Day */
            statement_day?: number | null;
            /** Due Day */
            due_day?: number | null;
            /**
             * Timezone
             * @default America/Mexico_City
             */
            timezone: string;
            /** Ordinary Rate */
            ordinary_rate?: number | string | null;
            /** Ordinary Rate Unit */
            ordinary_rate_unit?: ("annual" | "monthly" | "daily") | null;
            /** Ordinary Rate Type */
            ordinary_rate_type?: ("nominal" | "effective") | null;
            /** Ordinary Rate Valid From */
            ordinary_rate_valid_from?: string | null;
            /** Late Rate */
            late_rate?: number | string | null;
            /** Late Rate Unit */
            late_rate_unit?: ("annual" | "monthly" | "daily") | null;
            /** Late Rate Type */
            late_rate_type?: ("nominal" | "effective") | null;
            /** Late Rate Valid From */
            late_rate_valid_from?: string | null;
            /** Cat */
            cat?: number | string | null;
            /** Term Months */
            term_months?: number | null;
            /** Amortization Method */
            amortization_method?: ("fixed_payment" | "straight_line") | null;
            /**
             * Monthly Payment
             * @default 0
             */
            monthly_payment: number | string;
            /**
             * Payments Made
             * @default 0
             */
            payments_made: number;
            /** Start Date */
            start_date?: string | null;
            /** Next Due Date */
            next_due_date?: string | null;
            /** Notes */
            notes?: string | null;
        };
        /** LoansSummaryResponse */
        LoansSummaryResponse: {
            /** Total Balance */
            total_balance: string;
            /** Monthly Payment Total */
            monthly_payment_total: string;
        };
        /** LoginRequest */
        LoginRequest: {
            /**
             * Email
             * Format: email
             */
            email: string;
            /** Password */
            password: string;
        };
        /** ManualPlanCreateRequest */
        ManualPlanCreateRequest: {
            /**
             * Debt Id
             * Format: uuid
             */
            debt_id: string;
            /** Description */
            description: string;
            /** Installments */
            installments: components["schemas"]["ManualRow"][];
        };
        /** ManualRow */
        ManualRow: {
            /**
             * Month
             * Format: date
             */
            month: string;
            /** Amount */
            amount: number | string;
        };
        /** MonthPaymentRequest */
        MonthPaymentRequest: {
            /**
             * Paid On
             * Format: date
             */
            paid_on: string;
            /** Source Account Id */
            source_account_id?: string | null;
        };
        /** NextDueResponse */
        NextDueResponse: {
            /**
             * Debt Id
             * Format: uuid
             */
            debt_id: string;
            /** Name */
            name: string;
            /** Kind */
            kind: string;
            /**
             * Due Date
             * Format: date
             */
            due_date: string;
            /** Days Until Due */
            days_until_due: number;
            /** Amount Due */
            amount_due: string;
            /** Minimum Remaining */
            minimum_remaining: string | null;
        };
        /** NotificationListResponse */
        NotificationListResponse: {
            /** Items */
            items: components["schemas"]["NotificationResponse"][];
        };
        /** NotificationResponse */
        NotificationResponse: {
            /**
             * Id
             * Format: uuid
             */
            id: string;
            /** Type */
            type: string;
            /**
             * Debt Id
             * Format: uuid
             */
            debt_id: string;
            /**
             * Cycle Id
             * Format: uuid
             */
            cycle_id: string;
            /** Title */
            title: string;
            /** Message */
            message: string;
            /**
             * Due Date
             * Format: date
             */
            due_date: string;
            /** Status */
            status: string;
            /** Snoozed Until */
            snoozed_until: string | null;
            /**
             * Created At
             * Format: date-time
             */
            created_at: string;
        };
        /** NotificationSnoozeRequest */
        NotificationSnoozeRequest: {
            /**
             * Snoozed Until
             * Format: date
             */
            snoozed_until: string;
        };
        /** PasswordChangeRequest */
        PasswordChangeRequest: {
            /** New Password */
            new_password: string;
        };
        /** PaymentCalendarResponse */
        PaymentCalendarResponse: {
            /** Statement Date */
            statement_date: string | null;
            /** Due Date */
            due_date: string | null;
            /** Days Until Statement */
            days_until_statement: number | null;
            /** Days Until Due */
            days_until_due: number | null;
        };
        /** PaymentCreateRequest */
        PaymentCreateRequest: {
            /** Amount */
            amount: number | string;
            /**
             * Paid On
             * Format: date
             */
            paid_on: string;
            /** Source Account Id */
            source_account_id?: string | null;
            /** Installment Plan Id */
            installment_plan_id?: string | null;
            /**
             * Kind
             * @default regular
             * @enum {string}
             */
            kind: "regular" | "extra" | "installment";
            /** Note */
            note?: string | null;
        };
        /** PaymentListResponse */
        PaymentListResponse: {
            /** Items */
            items: components["schemas"]["PaymentResponse"][];
        };
        /** PaymentResponse */
        PaymentResponse: {
            /**
             * Id
             * Format: uuid
             */
            id: string;
            /**
             * Debt Id
             * Format: uuid
             */
            debt_id: string;
            /**
             * Cycle Id
             * Format: uuid
             */
            cycle_id: string;
            /** Amount */
            amount: string;
            /**
             * Paid On
             * Format: date
             */
            paid_on: string;
            /** Source Account Id */
            source_account_id: string | null;
            /** Installment Plan Id */
            installment_plan_id: string | null;
            /** Kind */
            kind: string;
            /** Status */
            status: string;
            /** Overpayment Amount */
            overpayment_amount: string;
            /** Note */
            note: string | null;
            /**
             * Created At
             * Format: date-time
             */
            created_at: string;
        };
        /** PaymentUpdateRequest */
        PaymentUpdateRequest: {
            /** Amount */
            amount?: number | string | null;
            /** Paid On */
            paid_on?: string | null;
            /** Source Account Id */
            source_account_id?: string | null;
            /** Installment Plan Id */
            installment_plan_id?: string | null;
            /** Kind */
            kind?: ("regular" | "extra" | "installment") | null;
            /** Note */
            note?: string | null;
        };
        /** PaymentVoidRequest */
        PaymentVoidRequest: {
            /** Reason */
            reason: string;
        };
        /** PeriodSummaryResponse */
        PeriodSummaryResponse: {
            /**
             * Window End
             * Format: date
             */
            window_end: string;
            /** Minimum Remaining Total */
            minimum_remaining_total: string;
            /** No Interest Remaining Total */
            no_interest_remaining_total: string;
            /** Loan Payments Total */
            loan_payments_total: string;
        };
        /** PlanResponse */
        PlanResponse: {
            /**
             * Id
             * Format: uuid
             */
            id: string;
            /**
             * Debt Id
             * Format: uuid
             */
            debt_id: string;
            /** Kind */
            kind: string;
            /** Description */
            description: string;
            /** Principal */
            principal: string;
            /** Charge */
            charge: string;
            /** Total To Pay */
            total_to_pay: string;
            /** Term Months */
            term_months: number;
            /** Monthly Share */
            monthly_share: string;
            /** Purchase Date */
            purchase_date: string | null;
            /** Annual Rate */
            annual_rate: string | null;
            /** Method */
            method: string | null;
            /** Charge Type */
            charge_type: string | null;
            /** Charge Value */
            charge_value: string | null;
            /** Status */
            status: string;
            /** Installments */
            installments: components["schemas"]["InstallmentResponse"][];
        };
        /** PurchasePlanCreateRequest */
        PurchasePlanCreateRequest: {
            /**
             * Debt Id
             * Format: uuid
             */
            debt_id: string;
            /** Description */
            description: string;
            /** Total */
            total: number | string;
            /** Term Months */
            term_months: number;
            /**
             * Purchase Date
             * Format: date
             */
            purchase_date: string;
            /**
             * Annual Rate
             * @default 0
             */
            annual_rate: number | string;
            /** Method */
            method?: ("french" | "flat") | null;
            /** First Month */
            first_month?: string | null;
        };
        /** ReceivableCreateRequest */
        ReceivableCreateRequest: {
            /** Debtor */
            debtor: string;
            /** Reason */
            reason?: string | null;
            /** Amount */
            amount: number | string;
        };
        /** ReceivableListResponse */
        ReceivableListResponse: {
            /** Items */
            items: components["schemas"]["ReceivableResponse"][];
            /** Total Pending */
            total_pending: string;
        };
        /** ReceivablePaymentRequest */
        ReceivablePaymentRequest: {
            /** Amount */
            amount: number | string;
        };
        /** ReceivableResponse */
        ReceivableResponse: {
            /**
             * Id
             * Format: uuid
             */
            id: string;
            /** Debtor */
            debtor: string;
            /** Reason */
            reason: string | null;
            /** Amount */
            amount: string;
            /** Paid Amount */
            paid_amount: string;
            /** Remaining */
            remaining: string;
            /** Settled */
            settled: boolean;
        };
        /** RegisterRequest */
        RegisterRequest: {
            /**
             * Email
             * Format: email
             */
            email: string;
            /** Password */
            password: string;
        };
        /** ReminderSettingsResponse */
        ReminderSettingsResponse: {
            /**
             * Debt Id
             * Format: uuid
             */
            debt_id: string;
            /** Statement Offsets */
            statement_offsets: number[];
            /** Due Offsets */
            due_offsets: number[];
            /** High Utilization Threshold */
            high_utilization_threshold: string | null;
            /** Enabled */
            enabled: boolean;
        };
        /** ReminderSettingsUpdateRequest */
        ReminderSettingsUpdateRequest: {
            /** Statement Offsets */
            statement_offsets?: number[];
            /** Due Offsets */
            due_offsets?: number[];
            /** High Utilization Threshold */
            high_utilization_threshold?: number | string | null;
            /**
             * Enabled
             * @default true
             */
            enabled: boolean;
        };
        /** StatementCaptureRequest */
        StatementCaptureRequest: {
            /** Statement Balance */
            statement_balance: number | string;
            /** Minimum Payment */
            minimum_payment: number | string;
            /** No Interest Payment */
            no_interest_payment: number | string;
        };
        /** SummaryCountsResponse */
        SummaryCountsResponse: {
            /** Cards */
            cards: number;
            /** Loans */
            loans: number;
            /** Overdue */
            overdue: number;
            /** Missing Statement */
            missing_statement: number;
        };
        /** TokenResponse */
        TokenResponse: {
            /** Access Token */
            access_token: string;
            /**
             * Token Type
             * @default bearer
             */
            token_type: string;
        };
        /** TransactionCreateRequest */
        TransactionCreateRequest: {
            /**
             * Account Id
             * Format: uuid
             */
            account_id: string;
            /**
             * Kind
             * @enum {string}
             */
            kind: "income" | "expense" | "interest" | "fee" | "adjustment";
            /** Amount */
            amount: number | string;
            /** Description */
            description: string;
            /** Category */
            category?: string | null;
            /**
             * Effective Date
             * Format: date
             */
            effective_date?: string;
        };
        /** TransactionResponse */
        TransactionResponse: {
            /**
             * Id
             * Format: uuid
             */
            id: string;
            /**
             * Account Id
             * Format: uuid
             */
            account_id: string;
            /** Kind */
            kind: string;
            /** Amount */
            amount: string;
            /** Description */
            description: string;
            /** Category */
            category: string | null;
            /**
             * Effective Date
             * Format: date
             */
            effective_date: string;
            /**
             * Created At
             * Format: date-time
             */
            created_at: string;
        };
        /** UpcomingDueResponse */
        UpcomingDueResponse: {
            /**
             * Debt Id
             * Format: uuid
             */
            debt_id: string;
            /** Name */
            name: string;
            /** Kind */
            kind: string;
            /**
             * Due Date
             * Format: date
             */
            due_date: string;
            /** Days Until Due */
            days_until_due: number;
            /** Minimum Remaining */
            minimum_remaining: string | null;
            /** No Interest Remaining */
            no_interest_remaining: string | null;
            /** Monthly Payment */
            monthly_payment: string | null;
            /** Cycle Status */
            cycle_status: string | null;
        };
        /** UserResponse */
        UserResponse: {
            /**
             * Id
             * Format: uuid
             */
            id: string;
            /**
             * Email
             * Format: email
             */
            email: string;
        };
        /** ValidationError */
        ValidationError: {
            /** Location */
            loc: (string | number)[];
            /** Message */
            msg: string;
            /** Error Type */
            type: string;
            /** Input */
            input?: unknown;
            /** Context */
            ctx?: Record<string, never>;
        };
        /** YieldResponse */
        YieldResponse: {
            /**
             * Account Id
             * Format: uuid
             */
            account_id: string;
            /** Balance Base */
            balance_base: string;
            /** Annual Rate */
            annual_rate: string;
            /** Rate Type */
            rate_type: string;
            /** Period Days */
            period_days: number;
            /** Estimated Yield */
            estimated_yield: string;
            /**
             * Disclaimer
             * @default Estimación informativa, no representa un abono confirmado.
             */
            disclaimer: string;
        };
    };
    responses: never;
    parameters: never;
    requestBodies: never;
    headers: never;
    pathItems: never;
}
export type $defs = Record<string, never>;
export interface operations {
    register_api_v1_auth_register_post: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["RegisterRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["UserResponse"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    login_api_v1_auth_login_post: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["LoginRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TokenResponse"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    logout_api_v1_auth_logout_post: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    me_api_v1_auth_me_get: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["UserResponse"];
                };
            };
        };
    };
    change_password_api_v1_auth_change_password_post: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["PasswordChangeRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    list_accounts_api_v1_accounts_get: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AccountResponse"][];
                };
            };
        };
    };
    create_account_api_v1_accounts_post: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["AccountCreateRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AccountResponse"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    update_account_api_v1_accounts__account_id__patch: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                account_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["AccountUpdateRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AccountResponse"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    account_yield_api_v1_accounts__account_id__yield_get: {
        parameters: {
            query?: {
                days?: number;
            };
            header?: never;
            path: {
                account_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["YieldResponse"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    balance_adjustment_api_v1_accounts__account_id__balance_adjustments_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                account_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["BalanceAdjustmentRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AccountResponse"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    list_transactions_api_v1_transactions_get: {
        parameters: {
            query?: {
                from_date?: string | null;
                to_date?: string | null;
                limit?: number;
                offset?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TransactionResponse"][];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    create_transaction_api_v1_transactions_post: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["TransactionCreateRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TransactionResponse"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    dashboard_api_v1_dashboard_summary_get: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["DashboardResponse"];
                };
            };
        };
    };
    list_cards_api_v1_cards_get: {
        parameters: {
            query?: {
                status?: ("active" | "settled" | "archived") | null;
                limit?: number;
                offset?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["DebtPageResponse"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    create_api_v1_cards_post: {
        parameters: {
            query?: never;
            header: {
                "Idempotency-Key": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CardCreateRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["DebtResponse"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    get_api_v1_cards__card_id__get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                card_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["DebtResponse"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    update_api_v1_cards__card_id__patch: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                card_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["DebtUpdateRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["DebtResponse"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    archive_api_v1_cards__card_id__archive_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                card_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    list_cycles_api_v1_cards__card_id__cycles_get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                card_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CycleListResponse"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    current_cycle_api_v1_cards__card_id__cycles_current_get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                card_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CycleResponse"] | null;
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    list_payments_api_v1_cards__card_id__payments_get: {
        parameters: {
            query?: {
                cycle_id?: string | null;
            };
            header?: never;
            path: {
                card_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PaymentListResponse"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    register_payment_api_v1_cards__card_id__payments_post: {
        parameters: {
            query?: {
                cycle_id?: string | null;
            };
            header: {
                "Idempotency-Key": string;
            };
            path: {
                card_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["PaymentCreateRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PaymentResponse"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    update_payment_api_v1_cards__card_id__payments__payment_id__patch: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                payment_id: string;
                card_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["PaymentUpdateRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PaymentResponse"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    void_payment_api_v1_cards__card_id__payments__payment_id__void_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                payment_id: string;
                card_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["PaymentVoidRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    apply_credit_balance_api_v1_cards__card_id__credit_balance_apply_post: {
        parameters: {
            query: {
                cycle_id: string;
            };
            header: {
                "Idempotency-Key": string;
            };
            path: {
                card_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CreditBalanceApplyRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CycleResponse"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    payment_calendar_api_v1_cards__card_id__payment_calendar_get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                card_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PaymentCalendarResponse"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    get_reminder_settings_api_v1_cards__card_id__reminder_settings_get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                card_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ReminderSettingsResponse"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    update_reminder_settings_api_v1_cards__card_id__reminder_settings_put: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                card_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ReminderSettingsUpdateRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ReminderSettingsResponse"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    set_statement_api_v1_cards__card_id__cycles__cycle_id__statement_put: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                cycle_id: string;
                card_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["StatementCaptureRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CycleResponse"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    list_debts_api_v1_debts_get: {
        parameters: {
            query?: {
                kind?: ("personal_loan" | "auto_loan" | "mortgage" | "other") | null;
                status?: ("active" | "settled" | "archived") | null;
                limit?: number;
                offset?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["DebtPageResponse"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    create_api_v1_debts_post: {
        parameters: {
            query?: never;
            header: {
                "Idempotency-Key": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["LoanCreateRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["DebtResponse"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    debts_summary_api_v1_debts_summary_get: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["DebtsSummaryResponse"];
                };
            };
        };
    };
    get_api_v1_debts__debt_id__get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                debt_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["DebtResponse"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    update_api_v1_debts__debt_id__patch: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                debt_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["DebtUpdateRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["DebtResponse"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    archive_api_v1_debts__debt_id__archive_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                debt_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    list_cycles_api_v1_debts__debt_id__cycles_get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                debt_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CycleListResponse"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    current_cycle_api_v1_debts__debt_id__cycles_current_get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                debt_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CycleResponse"] | null;
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    list_payments_api_v1_debts__debt_id__payments_get: {
        parameters: {
            query?: {
                cycle_id?: string | null;
            };
            header?: never;
            path: {
                debt_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PaymentListResponse"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    register_payment_api_v1_debts__debt_id__payments_post: {
        parameters: {
            query?: {
                cycle_id?: string | null;
            };
            header: {
                "Idempotency-Key": string;
            };
            path: {
                debt_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["PaymentCreateRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PaymentResponse"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    update_payment_api_v1_debts__debt_id__payments__payment_id__patch: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                payment_id: string;
                debt_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["PaymentUpdateRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PaymentResponse"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    void_payment_api_v1_debts__debt_id__payments__payment_id__void_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                payment_id: string;
                debt_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["PaymentVoidRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    apply_credit_balance_api_v1_debts__debt_id__credit_balance_apply_post: {
        parameters: {
            query: {
                cycle_id: string;
            };
            header: {
                "Idempotency-Key": string;
            };
            path: {
                debt_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CreditBalanceApplyRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CycleResponse"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    payment_calendar_api_v1_debts__debt_id__payment_calendar_get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                debt_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PaymentCalendarResponse"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    get_reminder_settings_api_v1_debts__debt_id__reminder_settings_get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                debt_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ReminderSettingsResponse"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    update_reminder_settings_api_v1_debts__debt_id__reminder_settings_put: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                debt_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ReminderSettingsUpdateRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ReminderSettingsResponse"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    amortization_api_v1_debts__debt_id__amortization_get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                debt_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AmortizationResponse"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    list_notifications_api_v1_notifications_get: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["NotificationListResponse"];
                };
            };
        };
    };
    mark_notification_read_api_v1_notifications__notification_id__read_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                notification_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    snooze_notification_api_v1_notifications__notification_id__snooze_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                notification_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["NotificationSnoozeRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    generate_notifications_api_v1_internal_notifications_generate_post: {
        parameters: {
            query?: never;
            header?: {
                "X-Service-Token"?: string | null;
            };
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["GenerateNotificationsResponse"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    create_manual_plan_api_v1_monthly_payments_plans_manual_post: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ManualPlanCreateRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PlanResponse"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    create_purchase_plan_api_v1_monthly_payments_plans_purchase_post: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["PurchasePlanCreateRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PlanResponse"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    create_deferral_plan_api_v1_monthly_payments_plans_deferral_post: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["DeferralPlanCreateRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PlanResponse"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    list_plans_api_v1_monthly_payments_plans_get: {
        parameters: {
            query?: {
                debt_id?: string | null;
                status?: ("active" | "completed" | "cancelled") | null;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PlanResponse"][];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    get_plan_api_v1_monthly_payments_plans__plan_id__get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                plan_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PlanResponse"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    cancel_plan_api_v1_monthly_payments_plans__plan_id__delete: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                plan_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    update_installment_api_v1_monthly_payments_installments__installment_id__patch: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                installment_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["InstallmentUpdateRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PlanResponse"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    pay_installment_api_v1_monthly_payments_installments__installment_id__payment_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                installment_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["InstallmentPaymentRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PlanResponse"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    unpay_installment_api_v1_monthly_payments_installments__installment_id__payment_delete: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                installment_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    pay_month_api_v1_monthly_payments_debts__debt_id__months__month__payment_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                debt_id: string;
                month: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["MonthPaymentRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PlanResponse"][];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    calendar_api_v1_monthly_payments_calendar_get: {
        parameters: {
            query: {
                from: string;
                to: string;
                debt_id?: string | null;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CalendarMonthResponse"][];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    list_receivables_api_v1_receivables_get: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ReceivableListResponse"];
                };
            };
        };
    };
    create_receivable_api_v1_receivables_post: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ReceivableCreateRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ReceivableResponse"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    register_payment_api_v1_receivables__receivable_id__payments_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                receivable_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ReceivablePaymentRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ReceivableResponse"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    delete_receivable_api_v1_receivables__receivable_id__delete: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                receivable_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    liveness_health_live_get: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        [key: string]: string;
                    };
                };
            };
        };
    };
    readiness_health_ready_get: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        [key: string]: string;
                    };
                };
            };
        };
    };
}
