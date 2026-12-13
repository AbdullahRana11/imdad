package pk.edu.imdad.sim;

import java.util.List;
import pk.edu.imdad.model.Candidate;
import pk.edu.imdad.model.Capability;
import pk.edu.imdad.model.WorldView;
import pk.edu.imdad.model.ZoneGraphView;
import pk.edu.imdad.model.ports.Router;

/**
 * Recursive connected-component router ranking eligible units by {@code (etaSeconds, unitId)}.
 */
public final class RecursiveRouter implements Router {
    /**
     * Creates a stateless recursive router.
     */
    public RecursiveRouter() {
    }

    /**
     * Ranks eligible free serviceable units across the entire connected component of {@code targetZoneId}.
     *
     * @param graph immutable zone graph projection
     * @param world immutable world snapshot
     * @param targetZoneId incident target zone
     * @param capability requested capability
     * @return eligible candidates ordered by {@code (etaSeconds, unitId)}
     */
    @Override
    public List<Candidate> rank(ZoneGraphView graph, WorldView world, String targetZoneId, Capability capability) {
        throw new UnsupportedOperationException("RecursiveRouter.rank not implemented yet");
    }

    /**
     * Ranks all reachable units matching {@code capability} including ineligible ones with exclusion reasons.
     *
     * @param graph immutable zone graph projection
     * @param world immutable world snapshot
     * @param targetZoneId incident target zone
     * @param capability requested capability
     * @return eligible candidates first sorted by {@code (etaSeconds, unitId)}, followed by excluded units
     */
    public List<Candidate> rankAllWithExclusions(ZoneGraphView graph, WorldView world, String targetZoneId, Capability capability) {
        throw new UnsupportedOperationException("RecursiveRouter.rankAllWithExclusions not implemented yet");
    }
}
