import { useRoute } from "./router";
import { Home } from "./views/Home";
import { Host } from "./views/Host";
import { Tv } from "./views/Tv";
import { Play } from "./views/Play";

export function App() {
  const route = useRoute();
  if (route.view === "host") return <Host code={route.code} />;
  if (route.view === "tv") return <Tv code={route.code} />;
  if (route.view === "play") return <Play code={route.code} />;
  return <Home />;
}
