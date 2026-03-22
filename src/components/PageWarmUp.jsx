import { useEffect }     from "react";
import { useAppReady }   from "../contexts/AppReadyContext";

const DEBUG = false;
const log   = (...args) => DEBUG && console.log("[IO][PageWarmUp]", ...args);

export default function PageWarmUp() {
  const { setPagesReady } = useAppReady();

  useEffect(() => {
    log("prefetch Experience & Skills bundles");
    Promise.all([
      import(/* webpackPrefetch: true */ "../components/Experience"),
      import(/* webpackPrefetch: true */ "../components/Skills")
    ])
      .then((mods) => {
        log("bundles loaded:", mods.map((m) => m.default.name));
        setPagesReady(true);
      })
      .catch((err) => console.error("[IO][PageWarmUp] error:", err));
  }, [setPagesReady]);

  return null;
}
