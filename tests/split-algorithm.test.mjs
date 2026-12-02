import assert from "node:assert/strict";
import test from "node:test";
import { calculateGroupBalances } from "../lib/split-algorithm.ts";

const members = [
  { id: "a", name: "Ayu", email: "ayu@example.test" },
  { id: "b", name: "Bima", email: "bima@example.test" },
  { id: "c", name: null, email: "citra@example.test" },
];

test("simplifies a shared expense into balanced transfers in integer cents", () => {
  const transfers = calculateGroupBalances({
    members,
    expenses: [
      {
        paidById: "a",
        totalCents: 10001,
        shares: [
          { userId: "a", amountCents: 3333 },
          { userId: "b", amountCents: 3334 },
          { userId: "c", amountCents: 3334 },
        ],
      },
    ],
    settlements: [],
  });

  assert.equal(transfers.length, 2);
  assert.deepEqual(
    transfers.map(({ payerId, receiverId, amountCents }) => ({
      payerId,
      receiverId,
      amountCents,
    })),
    [
      { payerId: "b", receiverId: "a", amountCents: 3334 },
      { payerId: "c", receiverId: "a", amountCents: 3334 },
    ],
  );
  assert.equal(transfers[1].payerName, "citra@example.test");
});

test("subtracts recorded payments from each member's net balance", () => {
  const transfers = calculateGroupBalances({
    members,
    expenses: [
      {
        paidById: "a",
        totalCents: 12000,
        shares: [
          { userId: "b", amountCents: 7000 },
          { userId: "c", amountCents: 5000 },
        ],
      },
    ],
    settlements: [{ payerId: "b", receiverId: "a", amountCents: 2000 }],
  });

  assert.deepEqual(
    transfers.map(({ payerId, receiverId, amountCents }) => ({
      payerId,
      receiverId,
      amountCents,
    })),
    [
      { payerId: "b", receiverId: "a", amountCents: 5000 },
      { payerId: "c", receiverId: "a", amountCents: 5000 },
    ],
  );
});

test("rejects splits that do not exactly match the expense total", () => {
  assert.throws(
    () =>
      calculateGroupBalances({
        members,
        expenses: [
          {
            paidById: "a",
            totalCents: 1000,
            shares: [{ userId: "b", amountCents: 999 }],
          },
        ],
        settlements: [],
      }),
    /add up to the expense total/,
  );
});
