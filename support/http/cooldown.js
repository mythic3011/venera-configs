function hasNonWhitespaceText(text) {
  const value = String(text || "");
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code !== 32 && code !== 9 && code !== 10 && code !== 13) {
      return true;
    }
  }
  return false;
}

function defaultRequestKey(method, url, body, isMutation) {
  if (!isMutation) {
    return `${method}:${url}`;
  }
  return null;
}

function createDomainQueue(requestState, domainKey, task) {
  const tail = requestState.queues.get(domainKey) || Promise.resolve();
  const run = tail.then(task, task);
  const queueNext = run.then(
    () => undefined,
    () => undefined,
  );
  requestState.queues.set(domainKey, queueNext);
  queueNext.finally(() => {
    if (requestState.queues.get(domainKey) === queueNext) {
      requestState.queues.delete(domainKey);
    }
  });
  return run;
}

function markCooldown(requestState, domainKey, cooldownMs) {
  requestState.cooldownUntil.set(domainKey, Date.now() + cooldownMs);
}

async function mapWithConcurrency(items, limit, worker) {
  const list = Array.isArray(items) ? items : [];
  if (list.length === 0) {
    return [];
  }
  const concurrency = Math.max(1, Math.min(Number(limit) || 1, list.length));
  const results = new Array(list.length);
  let nextIndex = 0;

  async function runWorker() {
    while (nextIndex < list.length) {
      const current = nextIndex;
      nextIndex += 1;
      results[current] = await worker(list[current], current);
    }
  }

  const workers = [];
  for (let i = 0; i < concurrency; i += 1) {
    workers.push(runWorker());
  }
  await Promise.all(workers);
  return results;
}

export {
  hasNonWhitespaceText,
  defaultRequestKey,
  createDomainQueue,
  markCooldown,
  mapWithConcurrency,
};

if (typeof module !== "undefined" && module && module.exports) {
  module.exports = {
    hasNonWhitespaceText,
    defaultRequestKey,
    createDomainQueue,
    markCooldown,
    mapWithConcurrency,
  };
}
