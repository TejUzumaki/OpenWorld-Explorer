window.colliders = [];
window.harvestables = [];
window.dynamicObjects = [];

window.World = {

    generate(scene){
        var dummy = new THREE.Object3D();
        this.generateTrees(scene, dummy);
        this.generateLargeTrees(scene, dummy);
        this.generateRocks(scene, dummy);
        this.generateBoulders(scene, dummy);
        this.generateBushes(scene, dummy);
        this.generateCrystals(scene, dummy);
    },

    /* ---- STANDARD TREES ---- */
    generateTrees(scene, dummy){
        var positions = [], attempts = 0;
        while(positions.length < 100 && attempts < 500){
            attempts++;
            var x = (Math.random()-0.5)*TERRAIN_SIZE*0.9, z = (Math.random()-0.5)*TERRAIN_SIZE*0.9;
            var y = getGroundHeight(x, z);
            if(y < WATER_LEVEL + 2 || y > 22) continue;
            var tooClose = false;
            for(var j=0;j<positions.length;j++){ var dx=x-positions[j].x, dz=z-positions[j].z; if(dx*dx+dz*dz<144){tooClose=true;break;} }
            if(tooClose) continue;
            positions.push({x,y,z});
        }
        var count = positions.length; if(count===0) return;
        var trunkGeo = new THREE.CylinderGeometry(0.7, 1.1, 7, 6); trunkGeo.translate(0,3.5,0);
        var trunkMesh = new THREE.InstancedMesh(trunkGeo, new THREE.MeshStandardMaterial({color:0x5c3a21,flatShading:true}), count);
        trunkMesh.castShadow = true;
        var leavesGeo = new THREE.IcosahedronGeometry(3.2, 1);
        var leavesMesh = new THREE.InstancedMesh(leavesGeo, new THREE.MeshStandardMaterial({color:0x256d2f,flatShading:true}), count);
        leavesMesh.castShadow = true;

        for(var i=0; i<count; i++){
            var p = positions[i];
            dummy.position.set(p.x, p.y, p.z); dummy.scale.setScalar(1); dummy.rotation.set(0,Math.random()*Math.PI*2,0); dummy.updateMatrix();
            trunkMesh.setMatrixAt(i, dummy.matrix);
            dummy.position.set(p.x, p.y+7, p.z); dummy.rotation.set(0,0,0); dummy.updateMatrix();
            leavesMesh.setMatrixAt(i, dummy.matrix);
            colliders.push({x:p.x, z:p.z, radius:1.8});
            harvestables.push({type:"tree", resource:"wood", amount:3, x:p.x, y:p.y+3.5, z:p.z, baseY:p.y, radius:2.5, baseHarvestTime:1.5, meshTrunk:trunkMesh, meshLeaves:leavesMesh, instanceId:i});
        }
        scene.add(trunkMesh); scene.add(leavesMesh);
    },

    /* ---- LARGE TREES ---- */
    generateLargeTrees(scene, dummy){
        var positions = [], attempts = 0;
        while(positions.length < 25 && attempts < 200){
            attempts++;
            var x = (Math.random()-0.5)*TERRAIN_SIZE*0.9, z = (Math.random()-0.5)*TERRAIN_SIZE*0.9;
            var y = getGroundHeight(x, z);
            if(y < WATER_LEVEL + 2 || y > 18) continue;
            var tooClose = false;
            for(var j=0;j<positions.length;j++){ var dx=x-positions[j].x, dz=z-positions[j].z; if(dx*dx+dz*dz<400){tooClose=true;break;} } // 20 unit spacing
            if(tooClose || blocked(x,z,6)) continue;
            positions.push({x,y,z});
        }
        var count = positions.length; if(count===0) return;
        var trunkGeo = new THREE.CylinderGeometry(1.5, 2.5, 16, 8); trunkGeo.translate(0,8,0);
        var trunkMesh = new THREE.InstancedMesh(trunkGeo, new THREE.MeshStandardMaterial({color:0x4a2a11,flatShading:true}), count);
        trunkMesh.castShadow = true;
        
        // Multiple leaf clusters for big canopy
        var leavesGeo = new THREE.IcosahedronGeometry(6, 1);
        var leavesMesh = new THREE.InstancedMesh(leavesGeo, new THREE.MeshStandardMaterial({color:0x1e5c22,flatShading:true}), count*3);
        leavesMesh.castShadow = true;

        for(var i=0; i<count; i++){
            var p = positions[i];
            dummy.position.set(p.x, p.y, p.z); dummy.scale.setScalar(1); dummy.rotation.set(0,Math.random()*Math.PI*2,0); dummy.updateMatrix();
            trunkMesh.setMatrixAt(i, dummy.matrix);

            // Main canopy
            dummy.position.set(p.x, p.y+16, p.z); dummy.rotation.set(0,0,0); dummy.updateMatrix();
            leavesMesh.setMatrixAt(i*3, dummy.matrix);
            // Branch clusters
            dummy.position.set(p.x+4, p.y+12, p.z+2); dummy.scale.setScalar(0.7); dummy.updateMatrix();
            leavesMesh.setMatrixAt(i*3+1, dummy.matrix);
            dummy.position.set(p.x-3, p.y+13, p.z-3); dummy.scale.setScalar(0.6); dummy.updateMatrix();
            leavesMesh.setMatrixAt(i*3+2, dummy.matrix);

            colliders.push({x:p.x, z:p.z, radius:3.5});
            harvestables.push({type:"tree", resource:"wood", amount:6, x:p.x, y:p.y+8, z:p.z, baseY:p.y, radius:4.0, baseHarvestTime:3.0, isLarge:true, meshTrunk:trunkMesh, meshLeaves:leavesMesh, instanceId:i});
        }
        scene.add(trunkMesh); scene.add(leavesMesh);
    },

    /* ---- ROCKS ---- */
    generateRocks(scene, dummy){
        var positions = [], attempts = 0;
        while(positions.length < 70 && attempts < 400){
            attempts++;
            var x = (Math.random()-0.5)*TERRAIN_SIZE*0.9, z = (Math.random()-0.5)*TERRAIN_SIZE*0.9;
            var y = getGroundHeight(x, z);
            if(y < WATER_LEVEL + 1) continue;
            var tooClose = false;
            for(var j=0;j<positions.length;j++){ var dx=x-positions[j].x, dz=z-positions[j].z; if(dx*dx+dz*dz<64){tooClose=true;break;} }
            if(tooClose || blocked(x,z,4)) continue;
            positions.push({x,y,z,scale:0.8+Math.random()*1.2});
        }
        var count = positions.length; if(count===0) return;
        var geo = new THREE.DodecahedronGeometry(1.5, 0);
        var mesh = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({color:0x6c747d,flatShading:true}), count);
        mesh.castShadow = true;
        for(var i=0; i<count; i++){
            var p = positions[i];
            dummy.position.set(p.x, p.y+p.scale*0.8, p.z); dummy.scale.setScalar(p.scale); dummy.rotation.set(Math.random(),Math.random(),0); dummy.updateMatrix();
            mesh.setMatrixAt(i, dummy.matrix);
            colliders.push({x:p.x, z:p.z, radius:1.5*p.scale});
            harvestables.push({type:"rock", resource:"stone", amount:2, x:p.x, y:p.y+p.scale*0.8, z:p.z, baseY:p.y, radius:2, baseHarvestTime:1.5, particleColor:0x6c747d, mesh:mesh, instanceId:i});
        }
        scene.add(mesh);
    },

    /* ---- BOULDERS ---- */
    generateBoulders(scene, dummy){
        var positions = [], attempts = 0;
        while(positions.length < 35 && attempts < 300){
            attempts++;
            var x = (Math.random()-0.5)*TERRAIN_SIZE*0.9, z = (Math.random()-0.5)*TERRAIN_SIZE*0.9;
            var y = getGroundHeight(x, z);
            if(y < 6) continue;
            var tooClose = false;
            for(var j=0;j<positions.length;j++){ var dx=x-positions[j].x, dz=z-positions[j].z; if(dx*dx+dz*dz<100){tooClose=true;break;} }
            if(tooClose || blocked(x,z,7)) continue;
            positions.push({x,y,z,scale:1.5+Math.random()*2});
        }
        var count = positions.length; if(count===0) return;
        var geo = new THREE.DodecahedronGeometry(2, 1);
        var mesh = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({color:0x5a5548,flatShading:true}), count);
        mesh.castShadow = true;
        for(var i=0; i<count; i++){
            var p = positions[i];
            dummy.position.set(p.x, p.y+p.scale*0.7, p.z); dummy.scale.setScalar(p.scale); dummy.rotation.set(Math.random()*2,Math.random()*2,0); dummy.updateMatrix();
            mesh.setMatrixAt(i, dummy.matrix);
            colliders.push({x:p.x, z:p.z, radius:2*p.scale});
            harvestables.push({type:"boulder", resource:"stone", amount:4, x:p.x, y:p.y+p.scale, z:p.z, baseY:p.y, radius:3, baseHarvestTime:2.5, particleColor:0x5a5548, mesh:mesh, instanceId:i});
        }
        scene.add(mesh);
    },

    /* ---- BUSHES ---- */
    generateBushes(scene, dummy){
        var positions = [], attempts = 0;
        while(positions.length < 100 && attempts < 400){
            attempts++;
            var x = (Math.random()-0.5)*TERRAIN_SIZE*0.9, z = (Math.random()-0.5)*TERRAIN_SIZE*0.9;
            var y = getGroundHeight(x, z);
            if(y < WATER_LEVEL+1.5 || y > 15) continue;
            positions.push({x,y,z});
        }
        var count = positions.length; if(count===0) return;
        var geo = new THREE.IcosahedronGeometry(1, 1);
        var mesh = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({color:0x3f8f3a,flatShading:true}), count);
        for(var i=0; i<count; i++){
            var p = positions[i];
            dummy.position.set(p.x, p.y+0.5, p.z); dummy.scale.setScalar(0.8+Math.random()*0.6); dummy.rotation.set(0,0,0); dummy.updateMatrix();
            mesh.setMatrixAt(i, dummy.matrix);
            harvestables.push({type:"bush", resource:"fiber", amount:1, x:p.x, y:p.y+0.5, z:p.z, baseY:p.y, radius:1.5, autoPickup:true, particleColor:0x3f8f3a, mesh:mesh, instanceId:i});
        }
        scene.add(mesh);
    },

    /* ---- CRYSTALS ---- */
    generateCrystals(scene, dummy){
        var positions = [], attempts = 0;
        while(positions.length < 45 && attempts < 300){
            attempts++;
            var x = (Math.random()-0.5)*TERRAIN_SIZE*0.9, z = (Math.random()-0.5)*TERRAIN_SIZE*0.9;
            var y = getGroundHeight(x, z);
            if(y > 5 || y < WATER_LEVEL) continue;
            positions.push({x,y,z});
        }
        var count = positions.length; if(count===0) return;
        var geo = new THREE.OctahedronGeometry(0.7);
        var mat = new THREE.MeshStandardMaterial({color:0x00ffff, flatShading:true, emissive:0x004466, emissiveIntensity:0.8}); // Glowing blue
        var mesh = new THREE.InstancedMesh(geo, mat, count);

        for(var i=0; i<count; i++){
            var p = positions[i];
            dummy.position.set(p.x, p.y+0.8, p.z); dummy.scale.setScalar(0.8+Math.random()*0.5); dummy.rotation.set(0,Math.random()*Math.PI,0); dummy.updateMatrix();
            mesh.setMatrixAt(i, dummy.matrix);
            harvestables.push({type:"crystal", resource:"crystal", amount:1, x:p.x, y:p.y+0.8, z:p.z, baseY:p.y, radius:1.2, autoPickup:true, particleColor:0x00ffff, mesh:mesh, instanceId:i});
        }
        scene.add(mesh);
    }
};

window.checkCollision = function(nx, nz){
    var radius = 1.0;
    for(var i=0; i<colliders.length; i++){
        var c = colliders[i], dx = nx-c.x, dz = nz-c.z;
        if(Math.sqrt(dx*dx + dz*dz) < c.radius + radius) return true;
    }
    return false;
};

function blocked(x,z,r){return colliders.some(function(c){return Math.hypot(x-c.x,z-c.z)<c.radius+r;});}
