# Widget grid v1
Two columns on mobile, four on desktop (900px and up). Small uses one column; medium two; large spans full width. Rows are content-aware rather than clipping or imposing a fixed height. The optional Home photo hero is a large widget. The portal header and shortcuts remain fixed above the grid.
Sizes are independently saved per portal/account/device in podscape-widget-sizes-v1. Existing order and visibility keys do not change. Resize in the widget library or canvas edit mode; reset returns sizes to defaults alongside existing layout reset. Widget capability policy keeps complex widgets large unless a meaningful compact variant exists. Dragging uses existing ordered swap gestures; it is not free-form coordinates or overlap.
Initial rollout: Home, Manager, Fun Zone, Shop. Index browsing, species details and other non-grid pages retain their existing layouts. Browser/device visual and gesture testing required.

Mixed-width drag targeting uses the card under the pointer, with ordered reflow. It does not use dense placement because that would make the visual and keyboard order differ. Rows may grow for readable content.
