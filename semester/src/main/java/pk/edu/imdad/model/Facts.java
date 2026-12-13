package pk.edu.imdad.model;

import java.util.Collections;
import java.util.EnumMap;
import java.util.EnumSet;
import java.util.LinkedHashSet;
import java.util.Map;
import java.util.Set;

/**
 * Immutable, evidence-validated incident facts consumed by IDRL evaluation.
 *
 * @param tags validated incident tags (canonicalized immutable set)
 * @param hazards map containing all three hazard keys ({@code injury}, {@code fire}, {@code trapped})
 * @param affected optional count of affected persons (0..1,000,000)
 * @param placeText optional validated landmark/place string (nonblank, max 256 chars)
 * @param evidenceFields validated evidence field keys
 * @param flags normalized boolean bridge flags
 */
public record Facts(
        Set<Tag> tags,
        Map<Hazard, HazardStatus> hazards,
        Integer affected,
        String placeText,
        Set<String> evidenceFields,
        Set<Flag> flags
) {
    /**
     * Canonicalizes collections defensively and enforces shape and cross-field consistency.
     */
    public Facts {
        tags = tags == null ? Set.of() : Collections.unmodifiableSet(tags.isEmpty() ? EnumSet.noneOf(Tag.class) : EnumSet.copyOf(tags));
        hazards = normalizeHazards(hazards);
        evidenceFields = evidenceFields == null ? Set.of() : Set.copyOf(new LinkedHashSet<>(evidenceFields));
        flags = flags == null ? Set.of() : Collections.unmodifiableSet(flags.isEmpty() ? EnumSet.noneOf(Flag.class) : EnumSet.copyOf(flags));
        validateConsistency(tags, hazards, affected, placeText, evidenceFields, flags);
    }

    private static Map<Hazard, HazardStatus> normalizeHazards(Map<Hazard, HazardStatus> input) {
        if (input == null || input.size() != Hazard.values().length) {
            throw new DomainException(ErrorCode.VALIDATION_ERROR, "hazards must contain exactly injury, fire, trapped", "data.hazards");
        }
        EnumMap<Hazard, HazardStatus> copy = new EnumMap<>(Hazard.class);
        for (Hazard h : Hazard.values()) {
            HazardStatus status = input.get(h);
            if (status == null) {
                throw new DomainException(ErrorCode.VALIDATION_ERROR, "Missing hazard key: " + h.wire(), "data.hazards." + h.wire());
            }
            copy.put(h, status);
        }
        return Collections.unmodifiableMap(copy);
    }

    private static void validateConsistency(
            Set<Tag> tags,
            Map<Hazard, HazardStatus> hazards,
            Integer affected,
            String placeText,
            Set<String> evidenceFields,
            Set<Flag> flags
    ) {
        throw new UnsupportedOperationException("Facts cross-field consistency validation not implemented yet");
    }
}
