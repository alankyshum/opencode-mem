import { CONFIG } from "../config.js";
import { memoryClient } from "./client.js";
import { log } from "../shared/logger.js";
export const PROJECT_BOOST = 0.05;
export function resolveRecallScope(recallScope, defaultScope) {
    if (recallScope === "default")
        return defaultScope;
    return recallScope;
}
export function applyProjectBoost(results, currentContainerTag, boost = PROJECT_BOOST) {
    return results
        .map((r) => ({
        ...r,
        similarity: r.similarity === undefined
            ? undefined
            : Math.min(1, r.similarity + (r.containerTag && r.containerTag === currentContainerTag ? boost : 0)),
    }))
        .sort((a, b) => (b.similarity ?? -Infinity) - (a.similarity ?? -Infinity));
}
export function filterRecallResults(results, filters) {
    return results.filter((r) => {
        if (filters.excludeSessionId) {
            if (r.sessionId === filters.excludeSessionId)
                return false;
        }
        if (filters.createdAfter !== undefined) {
            const t = typeof r.createdAt === "string" ? Date.parse(r.createdAt) : Number(r.createdAt);
            if (Number.isFinite(t) && t < filters.createdAfter)
                return false;
        }
        return true;
    });
}
export function mergeBoth(relevant, recent, maxMemories) {
    const seen = new Set();
    const out = [];
    for (const r of relevant) {
        if (out.length >= maxMemories)
            break;
        if (seen.has(r.id))
            continue;
        seen.add(r.id);
        out.push(r);
    }
    for (const r of recent) {
        if (out.length >= maxMemories)
            break;
        if (seen.has(r.id))
            continue;
        seen.add(r.id);
        out.push(r);
    }
    return out;
}
function searchResultToRecall(r) {
    return {
        id: r.id,
        memory: r.memory,
        similarity: r.similarity,
        selection: "semantic",
        createdAt: r.createdAt,
        projectName: r.projectName,
        containerTag: r.containerTag,
        metadata: r.metadata,
        sessionId: typeof r.sessionId === "string"
            ? r.sessionId
            : undefined,
    };
}
function listRowToRecall(m) {
    return {
        id: m.id,
        memory: m.summary,
        selection: "recent",
        createdAt: m.createdAt,
        projectName: m.projectName,
        metadata: m.metadata,
        sessionId: typeof m.sessionId === "string" ? m.sessionId : undefined,
    };
}
/**
 * Select memories for chat auto-injection according to chatMessage.recall.
 * Falls back to recent listing when relevant/both is requested but no query text
 * is available (e.g. V2 context rehydrate without a fresh prompt), or semantic
 * search fails. Successful searches with no eligible matches are not failures.
 */
export async function loadRecallMemories(opts) {
    const scope = resolveRecallScope(opts.recallScope, opts.defaultScope);
    const filters = {
        excludeSessionId: opts.excludeCurrentSession ? opts.sessionID : undefined,
        createdAfter: opts.maxAgeDays ? Date.now() - opts.maxAgeDays * 86400000 : undefined,
    };
    const listFilters = {
        excludeSessionId: filters.excludeSessionId,
        createdAfter: filters.createdAfter,
    };
    const mode = opts.recall;
    const loadRecent = async () => {
        const listResult = await memoryClient.listMemories(opts.containerTag, opts.maxMemories, scope, listFilters);
        if (!listResult.success)
            return [];
        return listResult.memories.map(listRowToRecall);
    };
    const loadRelevant = async () => {
        const query = opts.queryText.trim();
        // Over-fetch so session/age filters and project boost can still fill the slot budget.
        const fetchLimit = Math.max(opts.maxMemories * 3, opts.maxMemories);
        let searchRes;
        try {
            searchRes = await memoryClient.searchMemories(query, opts.containerTag, scope, {
                limit: fetchLimit,
                similarityThreshold: opts.similarityThreshold,
            });
        }
        catch {
            return null;
        }
        // Partial-shard warnings remain successful searches, even with no matches.
        if (!searchRes.success)
            return null;
        let results = searchRes.results.map(searchResultToRecall);
        results = filterRecallResults(results, filters);
        if (scope === "all-projects") {
            results = applyProjectBoost(results, opts.containerTag);
        }
        return results.slice(0, opts.maxMemories);
    };
    if (opts.maxMemories <= 0)
        return [];
    // No prompt text: cannot embed; fall back to newest-N listing.
    if (!opts.queryText?.trim()) {
        log("memory recall: no query text, falling back to recent listing", {
            sessionID: opts.sessionID,
            requested: mode,
        });
        return loadRecent();
    }
    const relevant = await loadRelevant();
    if (relevant === null) {
        log("memory recall: semantic search failed, falling back to recent listing", {
            sessionID: opts.sessionID,
            requested: mode,
        });
        // Return directly so both mode never repeats a short or failed recent load.
        try {
            return await loadRecent();
        }
        catch {
            log("memory recall: recent fallback failed", { sessionID: opts.sessionID });
            return [];
        }
    }
    if (mode === "relevant")
        return relevant;
    // both
    if (relevant.length >= opts.maxMemories)
        return relevant.slice(0, opts.maxMemories);
    const recent = await loadRecent();
    return mergeBoth(relevant, recent, opts.maxMemories);
}
/** Convenience wrapper using CONFIG + session prompt text. */
export async function loadRecallMemoriesForSession(containerTag, sessionID, queryText) {
    const threshold = typeof CONFIG.chatMessage.similarityThreshold === "number"
        ? CONFIG.chatMessage.similarityThreshold
        : CONFIG.similarityThreshold;
    return loadRecallMemories({
        containerTag,
        sessionID,
        queryText,
        maxMemories: CONFIG.chatMessage.maxMemories ?? 3,
        recall: CONFIG.chatMessage.recall ?? "relevant",
        recallScope: CONFIG.chatMessage.recallScope ?? "default",
        defaultScope: CONFIG.memory.defaultScope ?? "project",
        excludeCurrentSession: CONFIG.chatMessage.excludeCurrentSession ?? true,
        maxAgeDays: CONFIG.chatMessage.maxAgeDays,
        similarityThreshold: threshold,
    });
}
