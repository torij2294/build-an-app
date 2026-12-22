import React from "react";
import MapLibreGlobeDom, { MapLibreGlobeDomProps } from "./maplibre-globe-dom";

/**
 * Default (iOS / Web) 3D Satellite Globe Renderer with a WebGL surface and Canvas 2D fallback.
 */
export const GlobeRenderer = React.memo(function GlobeRenderer(
  props: MapLibreGlobeDomProps,
) {
  return <MapLibreGlobeDom {...props} />;
});
