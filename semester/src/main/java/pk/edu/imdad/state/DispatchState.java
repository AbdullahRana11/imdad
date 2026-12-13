package pk.edu.imdad.state;

import java.util.List;
import pk.edu.imdad.model.Binding;
import pk.edu.imdad.model.CaseSnapshot;
import pk.edu.imdad.model.UnitSnapshot;

/**
 * Mutable encapsulated ADT owning cases, units, bindings, and logical clock inside the coordinator.
 */
public final class DispatchState {
    /**
     * Constructs initial dispatch state from a unit roster.
     *
     * @param units initial unit snapshots
     */
    public DispatchState(List<UnitSnapshot> units) {
        throw new UnsupportedOperationException("DispatchState not implemented yet");
    }

    /**
     * Returns an immutable sorted list of all unit snapshots.
     * @return immutable unit snapshots
     */
    public List<UnitSnapshot> unitSnapshots() {
        throw new UnsupportedOperationException("DispatchState.unitSnapshots not implemented yet");
    }

    /**
     * Returns an immutable sorted list of all case snapshots.
     * @return immutable case snapshots
     */
    public List<CaseSnapshot> caseSnapshots() {
        throw new UnsupportedOperationException("DispatchState.caseSnapshots not implemented yet");
    }

    /**
     * Returns an immutable sorted list of all active bindings.
     * @return immutable active bindings
     */
    public List<Binding> bindingSnapshots() {
        throw new UnsupportedOperationException("DispatchState.bindingSnapshots not implemented yet");
    }

    /**
     * Returns the current logical simulation clock in seconds.
     * @return logical clock seconds
     */
    public long now() {
        throw new UnsupportedOperationException("DispatchState.now not implemented yet");
    }
}
