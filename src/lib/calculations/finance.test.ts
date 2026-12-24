import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateLoan,
  calculateDpsMaturity,
  isJournalBalanced,
  toBengaliDigits,
} from './finance.ts';

test('toBengaliDigits converts ASCII numerals', () => {
  assert.equal(toBengaliDigits('12,345.67'), '১২,৩৪৫.৬৭');
});

test('flat loan calculation totals match principal + interest', () => {
  const res = calculateLoan({
    principal: 100000,
    annualInterestRate: 12,
    durationMonths: 12,
    method: 'flat',
    frequency: 'monthly',
  });
  assert.equal(res.totalInterest, 12000);
  assert.equal(res.totalPayable, 112000);
  assert.equal(res.installmentCount, 12);
  const sumPrincipal = Math.round(res.schedule.reduce((s, r) => s + r.principalDue, 0));
  assert.equal(sumPrincipal, 100000);
});

test('reducing balance loan amortizes principal to zero', () => {
  const res = calculateLoan({
    principal: 50000,
    annualInterestRate: 10,
    durationMonths: 12,
    method: 'reducing',
    frequency: 'monthly',
  });
  assert.equal(res.installmentCount, 12);
  assert.equal(res.schedule[res.schedule.length - 1].remainingBalance, 0);
  assert.ok(res.totalInterest < 5000, 'Reducing interest should be less than flat 10%');
});

test('DPS and FDR maturity calculations', () => {
  const fdr = calculateDpsMaturity({
    type: 'fdr',
    amount: 50000,
    durationMonths: 12,
    annualInterestRate: 11,
  });
  assert.equal(fdr.expectedProfit, 5500);
  assert.equal(fdr.maturityAmount, 55500);

  const dps = calculateDpsMaturity({
    type: 'dps',
    amount: 1000,
    durationMonths: 36,
    annualInterestRate: 9,
  });
  assert.equal(dps.totalDeposit, 36000);
  assert.ok(dps.maturityAmount > 40000);
});

test('journal balancing check', () => {
  assert.equal(
    isJournalBalanced([
      { debit: 1500, credit: 0 },
      { debit: 0, credit: 1500 },
    ]),
    true
  );
  assert.equal(
    isJournalBalanced([
      { debit: 1500, credit: 0 },
      { debit: 0, credit: 1400 },
    ]),
    false
  );
});
