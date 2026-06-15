window.currentTarget = null;
window.harvestProgress = 0;
window.isHarvesting = false;
window.isAttacking = false;

window.Interaction = {

    update(delta){
        if(!window.camera) return;

        currentTarget = null;
        var bestDist = Infinity;
        var camPos = camera.position;
        var forward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).normalize();

        for(var i=0; i<harvestables.length; i++){
            var obj = harvestables[i];
            var dx = obj.x-camPos.x, dy = obj.y-camPos.y, dz = obj.z-camPos.z;
            var dist = Math.sqrt(dx*dx + dy*dy + dz*dz);
            if(dist > 8) continue;
            var dir = new THREE.Vector3(dx, dy, dz).normalize();
            if(dir.dot(forward) > 0.8 && dist < bestDist){
                bestDist = dist; currentTarget = obj;
            }
        }

        var text = document.getElementById("interaction-text");
        if(currentTarget){
            if(currentTarget.autoPickup) text.innerHTML = currentTarget.resource;
            else text.innerHTML = "Mine: " + currentTarget.resource;
            text.classList.remove("hidden");
        } else {
            text.innerHTML = ""; text.classList.add("hidden");
        }

        if(isHarvesting && currentTarget){
            if(currentTarget.autoPickup){ this.harvest(); return; }

            // Enforce Tool Requirements
            var equipped = window.inventorySlots ? window.inventorySlots[Inventory.selectedSlot] : null;
            var toolName = equipped ? equipped.name : null;
            if(currentTarget.isLarge && toolName !== 'axe'){ Inventory.popup("Requires Axe"); this.stopAttack(); return; }
            if(currentTarget.type === 'boulder' && toolName !== 'pickaxe'){ Inventory.popup("Requires Pickaxe"); this.stopAttack(); return; }

            var harvestTime = currentTarget.baseHarvestTime || 1.5;
            if(currentTarget.type === 'tree' && toolName === 'axe') harvestTime *= 0.3;
            if((currentTarget.type === 'rock' || currentTarget.type === 'boulder') && toolName === 'pickaxe') harvestTime *= 0.3;

            harvestProgress += delta;
            document.getElementById("harvest-bar").style.width = ((harvestProgress / harvestTime) * 100) + "%";
            if(harvestProgress >= harvestTime) this.harvest();
        } else if(isHarvesting && !currentTarget){
            this.stopAttack();
        }
    },

    startAttack(){
        if(!currentTarget) return;
        isHarvesting = true; isAttacking = true; harvestProgress = 0;
        if(!currentTarget.autoPickup) document.getElementById("harvest-container").style.display = "block";
    },

    stopAttack(){
        isHarvesting = false; isAttacking = false; harvestProgress = 0;
        document.getElementById("harvest-container").style.display = "none";
        document.getElementById("harvest-bar").style.width = "0%";
    },

    harvest(){
        if(!currentTarget){ this.stopAttack(); return; }

        Inventory.add(currentTarget.resource, currentTarget.amount);
        playSound(currentTarget.autoPickup ? 'pickup' : 'break');

        var color = currentTarget.particleColor || 0xffffff;
        if(currentTarget.type === 'tree') {
            this.spawnFallingTree(currentTarget);
            this.spawnParticles(currentTarget.x, currentTarget.y+5, currentTarget.z, 0x256d2f, 'leaf', 8);
        } else {
            var sizeMultiplier = currentTarget.type === 'boulder' ? 3.0 : 1.0;
            this.spawnParticles(currentTarget.x, currentTarget.y, currentTarget.z, color, currentTarget.type, 15, sizeMultiplier);
        }

        var m = new THREE.Matrix4().makeScale(0,0,0);
        if(currentTarget.type === 'tree'){
            currentTarget.meshTrunk.setMatrixAt(currentTarget.instanceId, m); currentTarget.meshTrunk.instanceMatrix.needsUpdate = true;
            var leavesId = currentTarget.isLarge ? currentTarget.instanceId * 3 : currentTarget.instanceId;
            currentTarget.meshLeaves.setMatrixAt(leavesId, m); currentTarget.meshLeaves.instanceMatrix.needsUpdate = true;
            if(currentTarget.isLarge){
                currentTarget.meshLeaves.setMatrixAt(leavesId+1, m); currentTarget.meshLeaves.setMatrixAt(leavesId+2, m);
                currentTarget.meshLeaves.instanceMatrix.needsUpdate = true;
            }
        } else if(currentTarget.mesh) {
            currentTarget.mesh.setMatrixAt(currentTarget.instanceId, m); currentTarget.mesh.instanceMatrix.needsUpdate = true;
        }

        var ci = colliders.findIndex(c => Math.abs(c.x-currentTarget.x)<1 && Math.abs(c.z-currentTarget.z)<1);
        if(ci >= 0) colliders.splice(ci, 1);

        var index = harvestables.indexOf(currentTarget);
        if(index >= 0) harvestables.splice(index, 1);

        this.stopAttack();
    },

    spawnFallingTree(obj){
        var group = new THREE.Group();
        group.position.set(obj.x, obj.baseY, obj.z);

        var h = obj.isLarge ? 16 : 7;
        var r = obj.isLarge ? 2.0 : 0.9;
        var trunkGeo = new THREE.CylinderGeometry(r*0.6, r, h, 6); trunkGeo.translate(0, h/2, 0);
        var trunkMat = new THREE.MeshStandardMaterial({color: obj.isLarge ? 0x4a2a11 : 0x5c3a21, flatShading:true, transparent:true, opacity:1.0});
        group.add(new THREE.Mesh(trunkGeo, trunkMat));

        var lR = obj.isLarge ? 6 : 3.2;
        var leavesGeo = new THREE.IcosahedronGeometry(lR, 1);
        var leavesMat = new THREE.MeshStandardMaterial({color:0x256d2f, flatShading:true, transparent:true, opacity:0.9});
        var leavesMesh = new THREE.Mesh(leavesGeo, leavesMat);
        leavesMesh.position.y = h;
        group.add(leavesMesh);

        var dir = new THREE.Vector3(obj.x - camera.position.x, 0, obj.z - camera.position.z).normalize();
        var angle = Math.atan2(dir.x, dir.z);
        group.rotation.y = angle;

        scene.add(group);
        dynamicObjects.push({ mesh: group, type: 'fall', life: 15.0, maxLife: 15.0, rotSpeed: 2.0, pos: new THREE.Vector3(obj.x, obj.baseY, obj.z), decayStarted: false });
    },

    spawnParticles(x, y, z, color, type, count, sizeMultiplier){
        sizeMultiplier = sizeMultiplier || 1.0;
        var geo;
        if(type === 'crystal') geo = new THREE.OctahedronGeometry(0.15 * sizeMultiplier);
        else if(type === 'boulder' || type === 'rock') geo = new THREE.DodecahedronGeometry(0.3 * sizeMultiplier, 0);
        else if(type === 'leaf') geo = new THREE.PlaneGeometry(0.3, 0.3);
        else geo = new THREE.BoxGeometry(0.2, 0.2, 0.2);

        var mat = new THREE.MeshStandardMaterial({color: color, flatShading: true, transparent: true, opacity: 1.0});
        
        for(var i=0; i<count; i++){
            var p = new THREE.Mesh(geo, mat.clone());
            p.position.set(x, y, z);
            var vel = new THREE.Vector3((Math.random()-0.5)*6, Math.random()*8+2, (Math.random()-0.5)*6);
            if(type === 'crystal') vel.multiplyScalar(0.5);
            if(type === 'boulder') vel.multiplyScalar(0.7);

            p.userData = { vel: vel, life: 1.5, rotSpeed: Math.random()*5 };
            scene.add(p);
            dynamicObjects.push(p);
        }
    },

    init(){
        var btn = document.getElementById("attack-btn");
        btn.addEventListener("touchstart", function(e){ e.preventDefault(); Interaction.startAttack(); }, {passive:false});
        btn.addEventListener("touchend", function(e){ e.preventDefault(); Interaction.stopAttack(); }, {passive:false});
        btn.addEventListener("touchcancel", function(){ Interaction.stopAttack(); });
    }
};

window.updateDynamicObjects = function(delta){
    for(var i = dynamicObjects.length - 1; i >= 0; i--){
        var obj = dynamicObjects[i];

        if(obj.type === 'fall'){
            if(obj.mesh.rotation.x < 1.5){ // Fall down
                obj.mesh.rotation.x += obj.rotSpeed * delta;
                obj.mesh.position.y -= 3 * delta;
            } else {
                obj.mesh.rotation.x = 1.5; // Rest on ground
                var dist = camera.position.distanceTo(obj.pos);
                if(dist > 25) obj.decayStarted = true;
                if(obj.decayStarted){
                    obj.life -= delta;
                    var opacity = Math.max(0, obj.life / 3.0);
                    obj.mesh.traverse(function(child) { if(child.material) child.material.opacity = opacity; });
                }
            }
            if(obj.life <= 0){
                scene.remove(obj.mesh);
                dynamicObjects.splice(i, 1);
            }
        } 
        else { // Particle
            obj.userData.life -= delta;
            obj.userData.vel.y -= 15 * delta; 
            obj.position.addScaledVector(obj.userData.vel, delta);
            obj.rotation.x += obj.userData.rotSpeed * delta;
            obj.material.opacity = Math.max(0, obj.userData.life / 0.5);

            if(obj.userData.life <= 0){
                scene.remove(obj);
                obj.geometry.dispose(); obj.material.dispose();
                dynamicObjects.splice(i, 1);
            }
        }
    }
};
