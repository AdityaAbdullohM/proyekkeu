import { prisma } from "@/lib/prisma";
import { calculateGroupBalances } from "@/lib/split-algorithm";
import { decimalToCents } from "@/lib/format";

export async function getGroupTransfers(groupId: string) {
  const [members, expenses, settlements] = await Promise.all([
    prisma.groupMember.findMany({
      where: { groupId },
      include: { user: { select: { id: true, name: true, email: true } } },
    }),
    prisma.groupExpense.findMany({
      where: { groupId },
      select: {
        paidById: true,
        totalAmount: true,
        splits: { select: { userId: true, amountOwed: true } },
      },
    }),
    prisma.settlement.findMany({
      where: { groupId },
      select: { payerId: true, receiverId: true, amount: true },
    }),
  ]);

  return calculateGroupBalances({
    members: members.map(({ user }) => user),
    expenses: expenses.map((expense) => ({
      paidById: expense.paidById,
      totalCents: decimalToCents(expense.totalAmount),
      shares: expense.splits.map((split) => ({
        userId: split.userId,
        amountCents: decimalToCents(split.amountOwed),
      })),
    })),
    settlements: settlements.map((settlement) => ({
      payerId: settlement.payerId,
      receiverId: settlement.receiverId,
      amountCents: decimalToCents(settlement.amount),
    })),
  });
}
