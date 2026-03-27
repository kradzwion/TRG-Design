export const calculateMagicMultiplier = (coords, realWorldDistance) => {
  const deltaX = coords.x2 - coords.x1;
  const deltaY = coords.y2 - coords.y1;
  const pixelDistance = Math.sqrt((deltaX * deltaX) + (deltaY * deltaY));
  return realWorldDistance / pixelDistance;
};