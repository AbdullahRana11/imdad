package pk.edu.imdad.state;

import java.util.List;
import pk.edu.imdad.model.Receipt;
import pk.edu.imdad.model.Trace;

/**
 * Mutable encapsulated ADT recording committed audit traces and idempotency receipts.
 */
public final class EventJournal {
    /** Maximum unique event receipts retained per run before requiring reset. */
    public static final int MAX_RECEIPTS = 20_000;

    /**
     * Constructs an empty event journal for a simulation run.
     *
     * @param runId active run identifier
     */
    public EventJournal(String runId) {
        throw new UnsupportedOperationException("EventJournal not implemented yet");
    }

    /**
     * Looks up a prior receipt by {@code (runId, eventId)}, throwing 409 if payload hash conflicts.
     *
     * @param runId run ID
     * @param eventId event ID
     * @param payloadHash canonical payload hash
     * @return existing receipt with {@code idempotentReplay=true}, or null if unseen
     */
    public Receipt findIdempotent(String runId, String eventId, String payloadHash) {
        throw new UnsupportedOperationException("EventJournal.findIdempotent not implemented yet");
    }

    /**
     * Records a committed receipt and its trace entries.
     *
     * @param receipt committed receipt
     * @param payloadHash canonical payload hash
     * @param newTraces trace entries emitted in this commit
     */
    public void recordCommit(Receipt receipt, String payloadHash, List<Trace> newTraces) {
        throw new UnsupportedOperationException("EventJournal.recordCommit not implemented yet");
    }

    /**
     * Returns an immutable copy of all traces or the latest {@code limit} traces.
     *
     * @param limit maximum trailing traces to return
     * @return immutable list of traces
     */
    public List<Trace> latestTraces(int limit) {
        throw new UnsupportedOperationException("EventJournal.latestTraces not implemented yet");
    }
}
