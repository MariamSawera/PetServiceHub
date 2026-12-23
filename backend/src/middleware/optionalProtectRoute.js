import protectRoute from "./protectRoute.js";

const optionalProtectRoute = (req, res, next) => {
  req.optionalAuth = true;
  return protectRoute(req, res, next);
};

export default optionalProtectRoute;
