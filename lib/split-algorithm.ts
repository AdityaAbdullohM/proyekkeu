export type SplitMember = {
  id: string;
  name: string | null;
  email: string;
};

export type SplitExpense = {
  paidById: string;
  totalCents: number;
  shares: Array<{ userId: string; amountCents: number }>;
};

export type SplitSettlement = {
  payerId: string;
  receiverId: string;
  amountCents: number;
};

export type DebtTransfer = {
  payerId: string;
  payerName: string;
  receiverId: string;
  receiverName: string;
  amountCents: number;
};

type Balance = { userId: string; amountCents: number };

function assertValidCents(value: number, label: string) {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError(`${label} must be a non-negative safe integer in cents.`);
  }
}

function nameFor(member: SplitMember) {
  return member.name?.trim() || member.email;
}

export function calculateGroupBalances({
  members,
  expenses,
  settlements,
}: {
  members: SplitMember[];
  expenses: SplitExpense[];
  settlements: SplitSettlement[];
}): DebtTransfer[] {
  const memberById = new Map<string, SplitMember>();
  const balances = new Map<string, number>();

  for (const member of members) {
    if (memberById.has(member.id)) {
      throw new Error(`Duplicate group member: ${member.id}`);
    }
    memberById.set(member.id, member);
    balances.set(member.id, 0);
  }

  const requireMember = (userId: string) => {
    const member = memberById.get(userId);
    if (!member) throw new Error(`User ${userId} is not a group member.`);
    return member;
  };
  const changeBalance = (userId: string, delta: number) => {
    requireMember(userId);
    const next = (balances.get(userId) ?? 0) + delta;
    if (!Number.isSafeInteger(next)) {
      throw new RangeError("Group balance exceeds the safe integer range.");
    }
    balances.set(userId, next);
  };

  for (const expense of expenses) {
    assertValidCents(expense.totalCents, "Expense total");
    requireMember(expense.paidById);
    const splitTotal = expense.shares.reduce((total, share) => {
      assertValidCents(share.amountCents, "Expense share");
      requireMember(share.userId);
      return total + share.amountCents;
    }, 0);
    if (splitTotal !== expense.totalCents) {
      throw new Error("Expense shares must add up to the expense total.");
    }

    changeBalance(expense.paidById, expense.totalCents);
    for (const share of expense.shares) {
      changeBalance(share.userId, -share.amountCents);
    }
  }

  for (const settlement of settlements) {
    assertValidCents(settlement.amountCents, "Settlement amount");
    requireMember(settlement.payerId);
    requireMember(settlement.receiverId);
    if (settlement.payerId === settlement.receiverId) {
      throw new Error("A member cannot settle a debt with themselves.");
    }
    changeBalance(settlement.payerId, settlement.amountCents);
    changeBalance(settlement.receiverId, -settlement.amountCents);
  }

  const totalBalance = [...balances.values()].reduce(
    (total, balance) => total + balance,
    0,
  );
  if (!Number.isSafeInteger(totalBalance)) {
    throw new RangeError("Total group balance exceeds the safe integer range.");
  }
  if (totalBalance !== 0) {
    throw new Error("Group balances must net to zero.");
  }

  const debtors: Balance[] = [...balances]
    .filter(([, amountCents]) => amountCents < 0)
    .map(([userId, amountCents]) => ({ userId, amountCents: -amountCents }));
  const creditors: Balance[] = [...balances]
    .filter(([, amountCents]) => amountCents > 0)
    .map(([userId, amountCents]) => ({ userId, amountCents }));
  const transfers: DebtTransfer[] = [];

  while (debtors.length > 0 && creditors.length > 0) {
    debtors.sort(
      (left, right) =>
        right.amountCents - left.amountCents ||
        left.userId.localeCompare(right.userId),
    );
    creditors.sort(
      (left, right) =>
        right.amountCents - left.amountCents ||
        left.userId.localeCompare(right.userId),
    );
    const debtor = debtors[0];
    const creditor = creditors[0];
    const amountCents = Math.min(debtor.amountCents, creditor.amountCents);
    const payer = requireMember(debtor.userId);
    const receiver = requireMember(creditor.userId);

    transfers.push({
      payerId: payer.id,
      payerName: nameFor(payer),
      receiverId: receiver.id,
      receiverName: nameFor(receiver),
      amountCents,
    });

    debtor.amountCents -= amountCents;
    creditor.amountCents -= amountCents;
    if (debtor.amountCents === 0) debtors.shift();
    if (creditor.amountCents === 0) creditors.shift();
  }

  return transfers;
}
