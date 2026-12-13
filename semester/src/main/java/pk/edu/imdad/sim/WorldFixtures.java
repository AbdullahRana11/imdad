package pk.edu.imdad.sim;

import java.util.List;
import pk.edu.imdad.model.UnitSnapshot;

/**
 * Deterministic synthetic Rawalpindi/Islamabad graph and unit roster fixtures ({@code demo} and {@code stress}).
 */
public final class WorldFixtures {
    /**
     * Immutable fixture bundle pairing a {@link ZoneGraph} and initial unit roster.
     *
     * @param name fixture name ({@code demo} or {@code stress})
     * @param graph synthetic zone graph
     * @param units initial unit roster
     */
    public record Fixture(String name, ZoneGraph graph, List<UnitSnapshot> units) {
    }

    private WorldFixtures() {
    }

    /**
     * Builds the Part 3.2 synthetic 6-zone, 5-unit demonstration fixture.
     * @return demo fixture
     */
    public static Fixture demo() {
        throw new UnsupportedOperationException("WorldFixtures.demo not implemented yet");
    }

    /**
     * Builds the Part 5.2 stress fixture with 10 ambulances {@code A01}..{@code A10} at {@code RWP}.
     * @return stress fixture
     */
    public static Fixture stress() {
        throw new UnsupportedOperationException("WorldFixtures.stress not implemented yet");
    }
}
