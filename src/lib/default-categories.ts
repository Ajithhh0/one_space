/** Standard categories seeded into every user's list on first use — editable afterwards. */
export const defaultExpenseCategories = [
  "Food & Drink",
  "Groceries",
  "Housing",
  "Transport",
  "Utilities",
  "Health",
  "Shopping",
  "Entertainment",
  "Travel",
  "Other",
] as const;

export const defaultIncomeCategories = [
  "Salary",
  "Freelance",
  "Business",
  "Investment",
  "Gifts",
  "Refunds",
  "Other",
] as const;

export const loanCategoryPrefix = "Loan: ";
export const creditCardBillCategoryPrefix = "Credit Card Bill: ";
