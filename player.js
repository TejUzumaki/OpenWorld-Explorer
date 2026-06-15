window.player = null;
window.camera = null;
window.yaw = 0;
window.pitch = 0;
window.playerVelocityY = 0;
window.isGrounded = true;
window.wantJump = false;
window.pointerLocked = false;
window.walkTime = 0;
window.isSprinting = false;
window.stepTimer = 0; // For footstep sounds

window.input = { moveX: 0, moveY: 0 };
window.keys = {};
window.equippedMesh = null;

window.equipItem = function(itemName) {
    if(equippedMesh) { camera.remove(equippedMesh); equippedMesh = null; }
    if(!itemName) return;

    if(itemName === 'axe') {
        var handleGeo = new THREE.BoxGeometry(0.12, 1.1, 0.12);
        var handleMat = new THREE.MeshStandardMaterial({color:0x5c3a21, flatShading:true});
        equippedMesh = new THREE.Mesh(handleGeo, handleMat);
        
        var headGeo = new THREE.BoxGeometry(0.2, 0.6, 0.12); // Vertical blade shape
        var headMat = new THREE.MeshStandardMaterial({color:0x8a8a8a, flatShading:true});
        var head = new THREE.Mesh(headGeo, headMat);
        head.position.set(0.15, 0.35, 0.0); // Offset to the side
        equippedMesh.add(head);

        equippedMesh.position.set(0.6, -0.5, -0.7);
        equippedMesh.rotation.set(0.3, -0.5, -0.8); // Angled nicely

    } else if(itemName === 'pickaxe') {
        var handleGeo = new THREE.BoxGeometry(0.12, 1.1, 0.12);
        var handleMat = new THREE.MeshStandardMaterial({color:0x5c3a21, flatShading:true});
        equippedMesh = new THREE.Mesh(handleGeo, handleMat);
        
        var headGeo = new THREE.BoxGeometry(0.7, 0.25, 0.12); // Horizontal crossbar
        var headMat = new THREE.MeshStandardMaterial({color:0x8a8a8a, flatShading:true});
        var head = new THREE.Mesh(headGeo, headMat);
        head.position.set(0, 0.45, 0);
        
        // Add the sharp points facing forward
        var pointGeo = new THREE.BoxGeometry(0.25, 0.2, 0.12);
        var point1 = new THREE.Mesh(pointGeo, headMat);
        point1.position.set(0.45, -0.1, 0); // Right point
        var point2 = new THREE.Mesh(pointGeo, headMat);
        point2.position.set(-0.45, -0.1, 0); // Left point
        head.add(point1); head.add(point2);
        
        equippedMesh.add(head);

        equippedMesh.position.set(0.6, -0.5, -0.7);
        equippedMesh.rotation.set(0.3, -0.5, -0.8);
    } else { return; }

    equippedMesh.userData.basePos = equippedMesh.position.clone();
    equippedMesh.userData.baseRot = equippedMesh.rotation.clone();
    camera.add(equippedMesh);
};

window.Player = {
    speed: 16,
    sprintSpeed: 28,
    height: 3.5,
    jumpForce: 12,
    gravity: 35,
    lookSensitivity: 0.003,

    init(cam){
        camera = cam; player = camera;
        var save = window.GameSave ? GameSave.loadWorld() : null;
        if(save && save.player){
            camera.position.set(save.player.x, save.player.y, save.player.z);
            yaw = save.player.yaw || 0; pitch = save.player.pitch || 0;
        } else { camera.position.set(0, 15, 30); }
        this.setupKeyboard(); this.setupMouseLook(); this.setupJoystick(); this.setupTouchLook(); this.setupJumpButton(); this.setupSprintButton();
    },

    update(delta){
        if(!camera) return;
        camera.rotation.set(0,0,0);
        camera.rotateY(yaw); camera.rotateX(pitch);

        var mx = 0, my = 0;
        if(keys['KeyW'] || keys['ArrowUp']) my -= 1;
        if(keys['KeyS'] || keys['ArrowDown']) my += 1;
        if(keys['KeyA'] || keys['ArrowLeft']) mx -= 1;
        if(keys['KeyD'] || keys['ArrowRight']) mx += 1;

        var finalMX = mx !== 0 ? mx : input.moveX;
        var finalMY = my !== 0 ? my : input.moveY;

        var move = new THREE.Vector3(finalMX, 0, finalMY);
        move.applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);

        var activeSprint = keys['ShiftLeft'] || keys['ShiftRight'] || isSprinting;
        var currentSpeed = activeSprint ? this.sprintSpeed : this.speed;

        var nextX = camera.position.x + move.x * currentSpeed * delta;
        var nextZ = camera.position.z + move.z * currentSpeed * delta;

        if(!checkCollision(nextX, camera.position.z)) camera.position.x = nextX;
        if(!checkCollision(camera.position.x, nextZ)) camera.position.z = nextZ;

        // Jump & Gravity
        var ground = getGroundHeight(camera.position.x, camera.position.z);
        var targetY = ground + this.height;
        if(camera.position.y <= targetY + 0.1 && playerVelocityY <= 0){
            isGrounded = true; playerVelocityY = 0;
            camera.position.y += (targetY - camera.position.y) * 0.3; 
        } else {
            isGrounded = false; playerVelocityY -= this.gravity * delta;
            camera.position.y += playerVelocityY * delta;
            if(camera.position.y < targetY){ camera.position.y = targetY; playerVelocityY = 0; isGrounded = true; }
        }
        if(wantJump && isGrounded){ playerVelocityY = this.jumpForce; isGrounded = false; wantJump = false; }

        // Water Overlay Logic
        var waterOverlay = document.getElementById("water-overlay");
        if(waterOverlay) {
            if(camera.position.y < WATER_LEVEL + 1.5) waterOverlay.style.opacity = 1;
            else waterOverlay.style.opacity = 0;
        }

        // Camera & Tool Animations & Footsteps
        var isMoving = Math.abs(finalMX) > 0.1 || Math.abs(finalMY) > 0.1;
        if(isMoving) walkTime += delta * (activeSprint ? 12 : 8);
        else walkTime = 0;

        // Footstep Sounds
        if(isMoving && isGrounded) {
            stepTimer += delta * (activeSprint ? 7 : 4.5);
            if(stepTimer > 1.0) {
                stepTimer = 0;
                playSound('step');
            }
        } else {
            stepTimer = 0.9; // Ready to play immediately on next step
        }

        var bobY = isMoving ? Math.sin(walkTime) * 0.06 : 0;
        var bobX = isMoving ? Math.cos(walkTime * 0.5) * 0.03 : 0;
        camera.position.y += bobY;

        if(equippedMesh){
            var targetPos = equippedMesh.userData.basePos.clone();
            var targetRot = equippedMesh.userData.baseRot.clone();
            
            targetPos.y += bobY * 0.5; targetPos.x += bobX;
            
            if(isAttacking){
                targetRot.x -= 1.2; // Swing down
                targetPos.z -= 0.2; 
                targetPos.y -= 0.2;
            }

            equippedMesh.position.lerp(targetPos, 0.2);
            equippedMesh.rotation.x += (targetRot.x - equippedMesh.rotation.x) * 0.2;
            equippedMesh.rotation.z += (targetRot.z - equippedMesh.rotation.z) * 0.2;
        }
    },

    setupKeyboard(){
        window.addEventListener('keydown', function(e){
            keys[e.code] = true;
            if(e.code === 'Space'){ wantJump = true; e.preventDefault(); }
            if(e.code >= 'Digit1' && e.code <= 'Digit5') Inventory.selectSlot(12 + parseInt(e.code.replace('Digit', '')) - 1);
        });
        window.addEventListener('keyup', function(e){ keys[e.code] = false; });
    },

    setupMouseLook(){
        var canvas = renderer.domElement;
        canvas.addEventListener('click', function(){ if(!pointerLocked) canvas.requestPointerLock(); });
        document.addEventListener('pointerlockchange', function(){ pointerLocked = document.pointerLockElement === canvas; });
        document.addEventListener('mousemove', function(e){
            if(!pointerLocked) return;
            yaw -= e.movementX * Player.lookSensitivity;
            pitch -= e.movementY * Player.lookSensitivity;
            pitch = THREE.MathUtils.clamp(pitch, -1.4, 1.4);
        });
        canvas.addEventListener('mousedown', function(e){ if(e.button === 0 && pointerLocked) Interaction.startAttack(); });
        canvas.addEventListener('mouseup', function(e){ if(e.button === 0) Interaction.stopAttack(); });
    },

    setupJoystick(){
        var zone = document.getElementById("left-joystick-zone"), knob = document.getElementById("left-knob"), touchId = null;
        function reset(){ input.moveX = 0; input.moveY = 0; knob.style.transform = "translate(-50%,-50%)"; }
        function update(touch){
            var rect = zone.getBoundingClientRect(), cx = rect.left+rect.width/2, cy = rect.top+rect.height/2;
            var dx = touch.clientX-cx, dy = touch.clientY-cy, max = 45, dist = Math.sqrt(dx*dx+dy*dy);
            if(dist > max){ dx = dx/dist*max; dy = dy/dist*max; }
            knob.style.transform = "translate(calc(-50% + "+dx+"px), calc(-50% + "+dy+"px))";
            input.moveX = dx/max; input.moveY = dy/max;
        }
        zone.addEventListener("touchstart", function(e){ e.preventDefault(); var t=e.changedTouches[0]; touchId=t.identifier; update(t); }, {passive:false});
        zone.addEventListener("touchmove", function(e){ e.preventDefault(); for(var i=0;i<e.changedTouches.length;i++){var t=e.changedTouches[i]; if(t.identifier===touchId) update(t);} }, {passive:false});
        zone.addEventListener("touchend", reset); zone.addEventListener("touchcancel", reset);
    },

    setupTouchLook(){
        var zone = document.getElementById("right-look-zone"), id = null, lx = 0, ly = 0;
        zone.addEventListener("touchstart", function(e){ var t = e.changedTouches[0]; id = t.identifier; lx = t.clientX; ly = t.clientY; }, {passive:false});
        zone.addEventListener("touchmove", function(e){
            e.preventDefault();
            for(var i=0;i<e.changedTouches.length;i++){
                var t = e.changedTouches[i]; if(t.identifier !== id) continue;
                yaw -= (t.clientX-lx)*Player.lookSensitivity*1.5; pitch -= (t.clientY-ly)*Player.lookSensitivity*1.5;
                pitch = THREE.MathUtils.clamp(pitch, -1.4, 1.4); lx = t.clientX; ly = t.clientY;
            }
        }, {passive:false});
        zone.addEventListener("touchend", function(){ id = null; });
    },

    setupJumpButton(){
        var btn = document.getElementById("jump-btn");
        btn.addEventListener("touchstart", function(e){ e.preventDefault(); wantJump = true; }, {passive:false});
    },

    setupSprintButton(){
        var btn = document.getElementById("sprint-btn");
        btn.addEventListener("touchstart", function(e){ e.preventDefault(); isSprinting = !isSprinting; }, {passive:false});
    }
};
