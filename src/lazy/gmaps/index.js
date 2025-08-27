import React from 'react';

export const APIProvider = React.lazy(() =>
  import('@vis.gl/react-google-maps').then(m => ({ default: m.APIProvider }))
);
export const Map = React.lazy(() =>
  import('@vis.gl/react-google-maps').then(m => ({ default: m.Map }))
);
export const Marker = React.lazy(() =>
  import('@vis.gl/react-google-maps').then(m => ({ default: m.Marker }))
);
export const AdvancedMarker = React.lazy(() =>
  import('@vis.gl/react-google-maps').then(m => ({ default: m.AdvancedMarker }))
);
