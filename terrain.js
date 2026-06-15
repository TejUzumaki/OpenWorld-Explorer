window.TERRAIN_SIZE = 800;
window.WATER_LEVEL = -3.5;

/* ---- Noise utilities ---- */
function hash2d(ix, iz){
    var n = Math.sin(ix * 12.9898 + iz * 78.233 + 1.0) * 43758.5453;
    return n - Math.floor(n);
}

function smoothNoise(x, z){
    var ix = Math.floor(x), iz = Math.floor(z);
    var fx = x - ix, fz = z - iz;
    var ux = fx * fx * (3.0 - 2.0 * fx);
    var uz = fz * fz * (3.0 - 2.0 * fz);
    var a = hash2d(ix, iz), b = hash2d(ix + 1, iz);
    var c = hash2d(ix, iz + 1), d = hash2d(ix + 1, iz + 1);
    return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

function fbm(x, z, octaves){
    var value = 0, amp = 1, freq = 1, maxAmp = 0;
    for(var i = 0; i < octaves; i++){
        value += smoothNoise(x * freq, z * freq) * amp;
        maxAmp += amp; amp *= 0.5; freq *= 2.0;
    }
    return value / maxAmp;
}

window.noise = function(x, z){
    var base = fbm(x * 0.005, z * 0.005, 5) * 28 - 4;
    var mNoise = fbm(x * 0.003 + 500, z * 0.003 + 500, 3);
    var mMask = Math.max(0, mNoise - 0.48) * 2.5;
    var mountains = mMask * mMask * 45;
    var valleyNoise = fbm(x * 0.004 + 1000, z * 0.004 + 1000, 3);
    var valley = 0;
    if(valleyNoise < 0.35) valley = (0.35 - valleyNoise) * 20;
    var detail = (smoothNoise(x * 0.04, z * 0.04) - 0.5) * 2;
    return base + mountains - valley + detail;
};

window.createTerrain = function(scene){
    var segments = 180;
    var geo = new THREE.PlaneGeometry(TERRAIN_SIZE, TERRAIN_SIZE, segments, segments);
    geo.rotateX(-Math.PI / 2);

    var pos = geo.attributes.position.array;
    var colors = [];

    // Minecraft-style Vibrant but not blown-out Colors
    var sand      = new THREE.Color(0xd4b96a);
    var pathDirt  = new THREE.Color(0x9e8e6e);
    var grassLow  = new THREE.Color(0x6bb33e);
    var grass     = new THREE.Color(0x5fa33a); // Lush Vibrant Green
    var grassDark = new THREE.Color(0x4a8530);
    var dirt      = new THREE.Color(0x8a6d3f);
    var cliffTop  = new THREE.Color(0x4a9e30);
    var cliffMid  = new THREE.Color(0x7a6e55);
    var cliffBot  = new THREE.Color(0x5a4e3e);
    var rock      = new THREE.Color(0x918a7e);
    var rockDark  = new THREE.Color(0x756e64);
    var snow      = new THREE.Color(0xf0ece8);

    for(var i = 0; i < pos.length; i += 3){
        var x = pos[i], z = pos[i + 2];
        var y = noise(x, z);
        pos[i + 1] = y;

        var nx = noise(x + 2, z) - noise(x - 2, z);
        var nz = noise(x, z + 2) - noise(x, z - 2);
        var slope = Math.sqrt(nx*nx + nz*nz) / 4.0; 
        var isCliff = slope > 0.5;

        var pathVal = smoothNoise(x * 0.008 + 2000, z * 0.008 + 2000);
        var isPath = pathVal > 0.6 && y > WATER_LEVEL + 2 && y < 8;

        var c;

        if(y < WATER_LEVEL + 1.5){
            c = sand.clone();
        } else if(isPath){
            c = pathDirt.clone();
            var edgeFade = (pathVal - 0.6) * 5.0;
            c.lerp(grass, 1.0 - Math.min(1, edgeFade));
        } else if(isCliff){
            var cliffHeightRange = 15;
            var t = Math.max(0, Math.min(1, (y - WATER_LEVEL) / cliffHeightRange));
            if(t > 0.7) c = cliffTop.clone().lerp(grass, (t - 0.7) / 0.3);
            else if(t > 0.3) c = cliffMid.clone();
            else c = cliffBot.clone();
        } else if(y < 3){
            var t = (y - WATER_LEVEL - 1.5) / (3 - WATER_LEVEL - 1.5);
            t = Math.max(0, Math.min(1, t));
            c = grassLow.clone().lerp(grass, t);
        } else if(y < 8){
            var dirtMask = smoothNoise(x * 0.02 + 200, z * 0.02 + 200);
            if(dirtMask > 0.58) c = dirt.clone();
            else c = grass.clone().lerp(grassDark, (y - 3) / 5);
        } else if(y < 18){
            var t = (y - 8) / 10;
            c = grassDark.clone().lerp(rock, t);
        } else if(y < 30){
            var t = (y - 18) / 12;
            c = rock.clone().lerp(rockDark, t);
        } else {
            var t = Math.min(1, (y - 30) / 10);
            c = rockDark.clone().lerp(snow, t);
        }

        var v = (smoothNoise(x * 0.08, z * 0.08) - 0.5) * 0.04;
        c.r = Math.max(0, Math.min(1, c.r + v));
        c.g = Math.max(0, Math.min(1, c.g + v));
        c.b = Math.max(0, Math.min(1, c.b + v));

        colors.push(c.r, c.g, c.b);
    }

    geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    var mat = new THREE.MeshStandardMaterial({
        vertexColors: true,
        flatShading: true,
        roughness: 0.9
    });

    var terrain = new THREE.Mesh(geo, mat);
    terrain.receiveShadow = true;
    scene.add(terrain);
    return terrain;
};

window.createWater = function(scene){
    var geo = new THREE.PlaneGeometry(TERRAIN_SIZE, TERRAIN_SIZE, 80, 80);
    geo.rotateX(-Math.PI / 2);
    var mat = new THREE.MeshStandardMaterial({ color: 0x2b84b8, transparent: true, opacity: 0.72 });
    mat.onBeforeCompile = function(shader){
        shader.uniforms.time = { value: 0 };
        shader.vertexShader = "uniform float time;\n" + shader.vertexShader;
        shader.vertexShader = shader.vertexShader.replace(
            "#include <begin_vertex>",
            "vec3 transformed = vec3(position);\n" +
            "transformed.y += sin(position.x * 0.12 + time) * 0.18;\n" +
            "transformed.y += cos(position.z * 0.10 + time * 0.8) * 0.18;"
        );
        mat.userData.shader = shader;
    };
    var water = new THREE.Mesh(geo, mat);
    water.position.y = WATER_LEVEL;
    scene.add(water);
    return water;
};

window.createClouds = function(scene){
    var group = new THREE.Group();
    var cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 1, transparent: true, opacity: 0.9 });
    for(var i = 0; i < 35; i++){
        var cloudCluster = new THREE.Group();
        var puffs = 3 + Math.floor(Math.random() * 4);
        var cloudGeo = new THREE.IcosahedronGeometry(5, 1); 
        for(var p = 0; p < puffs; p++){
            var puff = new THREE.Mesh(cloudGeo, cloudMat);
            puff.position.set((Math.random()-0.5)*18, (Math.random()-0.5)*3, (Math.random()-0.5)*12);
            puff.scale.set(1.5+Math.random()*1.5, 0.6+Math.random()*0.3, 1.2+Math.random()*0.8);
            cloudCluster.add(puff);
        }
        cloudCluster.position.set((Math.random()-0.5)*800, 85+Math.random()*30, (Math.random()-0.5)*800);
        cloudCluster.userData.speed = 1 + Math.random() * 3;
        group.add(cloudCluster);
    }
    scene.add(group);
    return group;
};

window.createSun = function(scene){
    var sunGeo = new THREE.SphereGeometry(12, 16, 16);
    var sunMat = new THREE.MeshBasicMaterial({ color: 0xffee88 });
    var sun = new THREE.Mesh(sunGeo, sunMat);
    scene.add(sun);
    return sun;
};

window.createStarsAndMoon = function(scene){
    var group = new THREE.Group();

    // Stars
    var starGeo = new THREE.BufferGeometry();
    var starPositions = [];
    for(var i=0; i<2000; i++){
        var r = 600;
        var theta = Math.random() * Math.PI * 2;
        var phi = Math.acos(2 * Math.random() - 1);
        starPositions.push(r * Math.sin(phi) * Math.cos(theta), r * Math.sin(phi) * Math.sin(theta), r * Math.cos(phi));
    }
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPositions, 3));
    var starMat = new THREE.PointsMaterial({color: 0xffffff, size: 1.5, sizeAttenuation: true});
    var stars = new THREE.Points(starGeo, starMat);
    group.add(stars);

    // Moon
    var moonGeo = new THREE.SphereGeometry(20, 16, 16);
    var moonMat = new THREE.MeshBasicMaterial({color: 0xdcdcdc});
    var moon = new THREE.Mesh(moonGeo, moonMat);
    moon.position.set(-300, 200, -400);
    group.add(moon);

    group.visible = false; // Starts daytime
    scene.add(group);
    return group;
};

window.getGroundHeight = function(x, z){ return noise(x, z); };
