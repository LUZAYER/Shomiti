const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toBengaliDigits(input: string | number): string {
  return String(input).replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

export function roundMoney(value: number): number {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

export function formatCurrency(
  amount: number,
  lang: 'bn' | 'en' = 'bn',
  showDecimals = true
): string {
  const num = Number(amount || 0);
  const formatted = num.toLocaleString(lang === 'bn' ? 'en-IN' : 'en-US', {
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  });
  return lang === 'bn' ? `${toBengaliDigits(formatted)} ৳` : `৳ ${formatted}`;
}

export function formatNumber(value: number, lang: 'bn' | 'en' = 'bn'): string {
  const str = Number(value || 0).toLocaleString('en-US');
  return lang === 'bn' ? toBengaliDigits(str) : str;
}

export function formatDate(dateStr: string | null | undefined, lang: 'bn' | 'en' = 'bn'): string {
  if (!dateStr) return '-';
  const d = new Date(dateStr.length === 10 ? `${dateStr}T00:00:00` : dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = String(d.getFullYear());
  const out = `${day}/${month}/${year}`;
  return lang === 'bn' ? toBengaliDigits(out) : out;
}

export interface LoanCalculationResult {
  totalInterest: number;
  totalPayable: number;
  installmentAmount: number;
  installmentCount: number;
  schedule: Array<{
    installmentNo: number;
    principalDue: number;
    interestDue: number;
    totalDue: number;
    remainingBalance: number;
  }>;
}

/**
 * Decimal-safe loan calculation supporting both Flat and Reducing Balance methods.
 */
export function calculateLoan(params: {
  principal: number;
  annualInterestRate: number;
  durationMonths: number;
  method: 'flat' | 'reducing';
  frequency: 'daily' | 'weekly' | 'monthly';
}): LoanCalculationResult {
  const { principal, annualInterestRate, durationMonths, method, frequency } = params;
  const installmentCount =
    frequency === 'daily'
      ? Math.max(1, durationMonths * 30)
      : frequency === 'weekly'
        ? Math.max(1, durationMonths * 4)
        : Math.max(1, durationMonths);

  const years = durationMonths / 12;

  if (method === 'flat') {
    const totalInterest = roundMoney((principal * annualInterestRate * years) / 100);
    const totalPayable = roundMoney(principal + totalInterest);
    const principalPer = roundMoney(principal / installmentCount);
    const interestPer = roundMoney(totalInterest / installmentCount);
    const installmentAmount = roundMoney(principalPer + interestPer);

    let balance = principal;
    const schedule = Array.from({ length: installmentCount }, (_, idx) => {
      const pDue = idx === installmentCount - 1 ? roundMoney(balance) : principalPer;
      const iDue =
        idx === installmentCount - 1
          ? roundMoney(totalInterest - interestPer * (installmentCount - 1))
          : interestPer;
      balance = Math.max(0, roundMoney(balance - pDue));
      return {
        installmentNo: idx + 1,
        principalDue: pDue,
        interestDue: iDue,
        totalDue: roundMoney(pDue + iDue),
        remainingBalance: balance,
      };
    });

    return { totalInterest, totalPayable, installmentAmount, installmentCount, schedule };
  }

  // Reducing balance EMI
  const periodsPerYear = frequency === 'daily' ? 365 : frequency === 'weekly' ? 52 : 12;
  const r = annualInterestRate / 100 / periodsPerYear;
  const emi =
    r === 0
      ? roundMoney(principal / installmentCount)
      : roundMoney(
          (principal * r * Math.pow(1 + r, installmentCount)) /
            (Math.pow(1 + r, installmentCount) - 1)
        );

  let balance = principal;
  let totalInterest = 0;
  const schedule = [];

  for (let i = 1; i <= installmentCount; i++) {
    const iDue = roundMoney(balance * r);
    const pDue = i === installmentCount ? roundMoney(balance) : roundMoney(emi - iDue);
    balance = Math.max(0, roundMoney(balance - pDue));
    totalInterest = roundMoney(totalInterest + iDue);
    schedule.push({
      installmentNo: i,
      principalDue: pDue,
      interestDue: iDue,
      totalDue: roundMoney(pDue + iDue),
      remainingBalance: balance,
    });
  }

  return {
    totalInterest,
    totalPayable: roundMoney(principal + totalInterest),
    installmentAmount: emi,
    installmentCount,
    schedule,
  };
}

/**
 * Calculate expected maturity amount for DPS (recurring monthly deposit) or FDR (lump sum).
 */
export function calculateDpsMaturity(params: {
  type: 'dps' | 'fdr';
  amount: number;
  durationMonths: number;
  annualInterestRate: number;
}): { totalDeposit: number; expectedProfit: number; maturityAmount: number } {
  const { type, amount, durationMonths, annualInterestRate } = params;
  if (type === 'fdr') {
    const totalDeposit = roundMoney(amount);
    const expectedProfit = roundMoney(
      (amount * annualInterestRate * (durationMonths / 12)) / 100
    );
    return {
      totalDeposit,
      expectedProfit,
      maturityAmount: roundMoney(totalDeposit + expectedProfit),
    };
  }

  // Monthly DPS compounding
  const r = annualInterestRate / 100 / 12;
  const totalDeposit = roundMoney(amount * durationMonths);
  const maturityAmount =
    r === 0
      ? totalDeposit
      : roundMoney(amount * ((Math.pow(1 + r, durationMonths) - 1) / r) * (1 + r));
  return {
    totalDeposit,
    expectedProfit: roundMoney(maturityAmount - totalDeposit),
    maturityAmount,
  };
}

export function isJournalBalanced(
  lines: Array<{ debit: number; credit: number }>
): boolean {
  const totalDebit = roundMoney(lines.reduce((s, l) => s + Number(l.debit || 0), 0));
  const totalCredit = roundMoney(lines.reduce((s, l) => s + Number(l.credit || 0), 0));
  return totalDebit === totalCredit && totalDebit > 0;
}

export function makeIdempotencyKey(prefix = 'op'): string {
  const rand =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}-${rand}`;
}
