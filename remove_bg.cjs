const Jimp = require('jimp');

async function removeBg() {
  try {
    const image = await Jimp.read('public/car.jpg');
    const width = image.bitmap.width;
    const height = image.bitmap.height;
    
    const visited = new Uint8Array(width * height);
    const queue = [];
    
    for(let x=0; x<width; x++) {
      queue.push([x, 0]); visited[x] = 1;
      queue.push([x, height-1]); visited[(height-1)*width + x] = 1;
    }
    for(let y=0; y<height; y++) {
      queue.push([0, y]); visited[y*width] = 1;
      queue.push([width-1, y]); visited[y*width + width-1] = 1;
    }
    
    const isBg = (r, g, b) => {
      // Všechny světlé pixely (včetně stínů nad autem, pokud jsou dostatečně světlé)
      return r > 200 && g > 200 && b > 200;
    };

    let head = 0;
    while (head < queue.length) {
      const [x, y] = queue[head++];
      const idx = (y * width + x) * 4;
      
      const r = image.bitmap.data[idx];
      const g = image.bitmap.data[idx + 1];
      const b = image.bitmap.data[idx + 2];
      
      if (isBg(r, g, b)) {
        image.bitmap.data[idx + 3] = 0; // Transparent
        
        const neighbors = [
          [x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]
        ];
        
        for (let i = 0; i < neighbors.length; i++) {
          const nx = neighbors[i][0];
          const ny = neighbors[i][1];
          if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
            const nIdx = ny * width + nx;
            if (visited[nIdx] === 0) {
              visited[nIdx] = 1;
              queue.push([nx, ny]);
            }
          }
        }
      }
    }
    await image.writeAsync('public/car.png');
    console.log("Background removed with flood fill.");
  } catch(e) { console.error(e); }
}
removeBg();
