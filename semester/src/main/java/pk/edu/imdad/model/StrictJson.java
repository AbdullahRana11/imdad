package pk.edu.imdad.model;

import com.fasterxml.jackson.databind.ObjectMapper;

/**
 * Strict JSON parser and serializer enforcing duplicate-key rejection, known-fields-only,
 * and zero scalar type coercion.
 */
public final class StrictJson {
    private StrictJson() {
    }

    /**
     * Returns the configured strict Jackson {@link ObjectMapper}.
     * @return strict mapper
     */
    public static ObjectMapper mapper() {
        throw new UnsupportedOperationException("StrictJson.mapper not implemented yet");
    }

    /**
     * Parses a strict JSON event envelope, rejecting duplicate keys, unknown fields,
     * and scalar coercions such as boolean-as-int or string-as-int.
     *
     * @param json raw JSON string
     * @return validated immutable {@link EventEnvelope}
     * @throws DomainException on malformed JSON or contract violation
     */
    public static EventEnvelope parseEvent(String json) {
        throw new UnsupportedOperationException("StrictJson.parseEvent not implemented yet");
    }

    /**
     * Serializes an object to compact JSON UTF-8 string.
     *
     * @param value object to serialize
     * @return JSON string
     */
    public static String stringify(Object value) {
        throw new UnsupportedOperationException("StrictJson.stringify not implemented yet");
    }

    /**
     * Serializes an object to canonical deterministic JSON (sorted object keys, preserved array order).
     *
     * @param value object to serialize
     * @return canonical JSON string
     */
    public static String canonicalStringify(Object value) {
        throw new UnsupportedOperationException("StrictJson.canonicalStringify not implemented yet");
    }
}
