package app.chalkline.mobile;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Uses Android's own screen pinning. The person confirms it, and can always leave with the system gesture. */
@CapacitorPlugin(name = "FocusLock")
public class FocusLockPlugin extends Plugin {
    @PluginMethod
    public void start(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            try { getActivity().startLockTask(); call.resolve(); } catch (Exception e) { call.reject("Screen pinning is not available", e); }
        });
    }

    @PluginMethod
    public void stop(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            try { getActivity().stopLockTask(); } catch (Exception ignored) { /* Already unpinned by the person. */ }
            call.resolve();
        });
    }
}
