package pk.edu.imdad.model;

import java.util.Objects;

/**
 * Immutable validated event command envelope entering the simulation coordinator.
 *
 * @param runId simulation run identifier
 * @param eventId unique event identifier within the run
 * @param type event command type
 * @param caseId case identifier (required for case events, null for global events)
 * @param revision facts revision (required positive for {@code facts}, null otherwise)
 * @param data typed event payload matching {@code type}
 * @param canonicalPayloadHash SHA-256 hex digest of the canonicalized typed payload for idempotency checks
 */
public record EventEnvelope(
        String runId,
        String eventId,
        EventType type,
        String caseId,
        Long revision,
        EventPayload data,
        String canonicalPayloadHash
) {
    /**
     * Enforces structural envelope rules across event types.
     */
    public EventEnvelope {
        ModelPreconditions.requireId(runId, "runId");
        ModelPreconditions.requireId(eventId, "eventId");
        Objects.requireNonNull(type, "type");
        Objects.requireNonNull(data, "data");
        ModelPreconditions.requireSha256Hex(canonicalPayloadHash, "canonicalPayloadHash");
        validateCombination(type, caseId, revision, data);
    }

    private static void validateCombination(EventType type, String caseId, Long revision, EventPayload data) {
        throw new UnsupportedOperationException("EventEnvelope combination validation not implemented yet");
    }
}
