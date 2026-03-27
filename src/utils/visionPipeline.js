// --- THE COMPUTER VISION PIPELINE ---

export const extractWallsFromImage = (imageElement, canvasId) => {
  // Make sure OpenCV is loaded
  if (!window.cv) {
    alert("OpenCV is still loading. Try again in a second!");
    return [];
  }

  // 1. Read the image into OpenCV
  let src = window.cv.imread(imageElement);
  let dst = new window.cv.Mat();
  let edges = new window.cv.Mat();
  let lines = new window.cv.Mat();

  // 2. Binarization & Grayscale (Remove noise)
  window.cv.cvtColor(src, dst, window.cv.COLOR_RGBA2GRAY, 0);
  window.cv.threshold(dst, dst, 120, 255, window.cv.THRESH_BINARY);

  // 3. Canny Edge Detection (Find the wall borders)
  window.cv.Canny(dst, edges, 50, 200, 3);

  // 4. Hough Line Transform (Convert pixels to Math Vectors)
  // Parameters: (image, lines, rho, theta, threshold, minLineLength, maxLineGap)
  window.cv.HoughLinesP(edges, lines, 1, Math.PI / 180, 50, 30, 10);

  let rawLines = [];
  for (let i = 0; i < lines.rows; ++i) {
    let x1 = lines.data32S[i * 4];
    let y1 = lines.data32S[i * 4 + 1];
    let x2 = lines.data32S[i * 4 + 2];
    let y2 = lines.data32S[i * 4 + 3];
    rawLines.push({ x1, y1, x2, y2 });
  }

  // Clean up OpenCV memory (Crucial in React!)
  src.delete(); dst.delete(); edges.delete(); lines.delete();

  // 5. Orthogonal Snapping (The Physics Engine)
  return snapToGrid(rawLines);
};

// --- THE SNAPPING ENGINE ---
// Forces messy, slanted lines to be perfectly horizontal or vertical
const snapToGrid = (lines) => {
  return lines.map(line => {
    const dx = Math.abs(line.x2 - line.x1);
    const dy = Math.abs(line.y2 - line.y1);

    // If the line is wider than it is tall, force it to be perfectly horizontal
    if (dx > dy) {
      const avgY = (line.y1 + line.y2) / 2;
      return { x1: line.x1, y1: avgY, x2: line.x2, y2: avgY };
    } 
    // Otherwise, force it to be perfectly vertical
    else {
      const avgX = (line.x1 + line.x2) / 2;
      return { x1: avgX, y1: line.y1, x2: avgX, y2: line.y2 };
    }
  });
};