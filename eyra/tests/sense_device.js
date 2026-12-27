/* Test harness only. Exercise the PS VR2 PC path through IWER's generic,
 * tracked WebXR controllers. This simulates Sense layout, not Sony hardware.
 * No polyfill or device configuration is installed in the shipped viewer. */
function installSenseTest(XRDevice, generic) {
  const pad = (hand, lower, upper) => {
    const { gamepad } = generic.layout[hand];
    return {
      numHapticActuators: 1,
      gamepad: {
        mapping: gamepad.mapping,
        axes: gamepad.axes.map((x) => x && { ...x }),
        buttons: [
          ...gamepad.buttons.slice(0, 4).map((x) => x && { ...x }),
          { id: lower, type: "binary" },
          { id: upper, type: "binary" },
        ],
      },
    };
  };
  const config = {
    name: "PS VR2 PC control test",
    controllerConfig: {
      profileId: generic.profileId,
      fallbackProfileIds: [],
      layout: { left: pad("left", "square", "triangle"), right: pad("right", "cross", "circle") },
    },
    supportedSessionModes: ["inline", "immersive-vr"],
    supportedFeatures: ["viewer", "local", "local-floor", "bounded-floor"],
    supportedFrameRates: [90, 120],
    internalNominalFrameRate: 90,
    environmentBlendModes: { "immersive-vr": "opaque" },
    interactionMode: "world-space",
    isSystemKeyboardSupported: false,
    userAgent: navigator.userAgent,
  };
  const device = new XRDevice(config);
  device.stereoEnabled = true;
  device.ipd = 0.064;
  device.installRuntime({ forceInstall: true });
  window.device = device;
  window.xrRequests = [];
  const request = navigator.xr.requestSession.bind(navigator.xr);
  navigator.xr.requestSession = async (mode, features) => {
    window.xrRequests.push({ mode, features });
    const session = await request(mode, features);
    if (window.failFloor) {
      session.requestReferenceSpace = () => Promise.reject(new Error("local-floor test"));
      session.addEventListener("end", () => {
        window.failedSessionClosed = true;
      });
    }
    return session;
  };
}
