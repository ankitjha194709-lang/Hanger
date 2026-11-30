// Layer 8: Cancellation Window logic
const auditLogger = require('./auditLogger');

// In-memory store for pending transactions. 
// In production, this would be Redis with strict TTLs.
const pendingTransactions = new Map();

function getMillisecondsToMidnight() {
  const now = new Date();
  const midnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    23, 59, 59, 999
  );
  return midnight.getTime() - now.getTime();
}

/**
 * Registers a new transaction for the cancellation window.
 * Calculates TTL based on whichever is sooner: 30 mins OR 23:59:59 today.
 */
function registerTransaction(pnr, agentId, pcc) {
  const maxWindowMs = 30 * 60 * 1000; // 30 minutes
  const msToMidnight = getMillisecondsToMidnight();
  
  // Midnight Truncation Rule
  const actualTtlMs = Math.min(maxWindowMs, msToMidnight);

  const timeoutId = setTimeout(() => {
    commitTransaction(pnr, agentId, pcc);
  }, actualTtlMs);

  pendingTransactions.set(pnr, {
    agentId,
    pcc,
    timeoutId,
    expiresAt: Date.now() + actualTtlMs
  });

  auditLogger.logEvent('INFO', pcc, agentId, 'TRANSACTION_REGISTERED', { pnr, ttl: actualTtlMs });
  
  return actualTtlMs;
}

/**
 * Cancels a transaction within the window
 */
function cancelTransaction(pnr, agentId) {
  const transaction = pendingTransactions.get(pnr);
  
  if (!transaction) {
    throw new Error('Transaction not found or window already closed');
  }

  // Security check: Only the agent who created it (or an admin) can cancel
  if (transaction.agentId !== agentId) {
    throw new Error('Unauthorized to cancel this transaction');
  }

  clearTimeout(transaction.timeoutId);
  pendingTransactions.delete(pnr);

  // In a real Sabre integration, we would issue the Sabre cancel command here
  console.log(`[Rollback Service] Successfully rolled back transaction ${pnr}`);
  auditLogger.logEvent('WARN', transaction.pcc, agentId, 'TRANSACTION_ROLLED_BACK', { pnr });

  return true;
}

/**
 * Commits a transaction (fires when TTL expires or manually overridden)
 */
function commitTransaction(pnr, agentId, pcc) {
  if (pendingTransactions.has(pnr)) {
    pendingTransactions.delete(pnr);
    
    // In a real Sabre integration, this implies the PNR is permanently finalized
    console.log(`[Rollback Service] Transaction ${pnr} window closed. Ticket is finalized.`);
    auditLogger.logEvent('INFO', pcc, agentId, 'TRANSACTION_FINALIZED', { pnr });
  }
}

module.exports = {
  registerTransaction,
  cancelTransaction
};
