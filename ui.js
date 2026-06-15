window.UI = {
    day: 1,
    minimapCtx: null,

    init(){
        this.cache();
        var save = window.GameSave ? GameSave.loadWorld() : null;
        if(save && save.inventorySlots) Inventory.load(save.inventorySlots);
        else Inventory.refresh();

        var canvas = document.getElementById("minimap-canvas");
        if(canvas) this.minimapCtx = canvas.getContext("2d");
        document.getElementById("map-btn").addEventListener("click", function(){ document.getElementById("minimap-container").classList.toggle("hidden"); });
    },

    cache(){
        this.dayText = document.getElementById("day-text");
        this.timeText = document.getElementById("time-text");
    },

    updateClock(){
        this.day = 1;
        this.dayText.innerHTML = "Day 1";
        this.timeText.innerHTML = "12:00"; // Fixed time
    },

    updateSky(){
        if(!window.scene || !window.sunLight) return;
        
        // Fixed Midday Sun Position
        sunLight.position.set(100, 150, 80);
        sunLight.intensity = 1.2;
        ambientLight.intensity = 0.8;

        if(window.sunMesh){ 
            window.sunMesh.position.set(400, 300, -200); 
            window.sunMesh.visible = true; 
        }
        
        // Keep night sky hidden permanently
        if(window.skyNight) window.skyNight.visible = false;

        // Fixed Bright Blue Sky
        var sky = new THREE.Color();
        sky.setHSL(0.6, 0.6, 0.6); 
        scene.background = sky;
        if(scene.fog) scene.fog.color.copy(sky);

        // Clouds still move
        if(window.cloudGroup){
            window.cloudGroup.children.forEach(function(c){
                c.position.x += c.userData.speed * 0.05;
                if(c.position.x > 400) c.position.x = -400;
            });
        }
    },

    updateMinimap(){
        if(!this.minimapCtx || !window.camera) return;
        var ctx = this.minimapCtx, size = 140, halfSize = size / 2;
        ctx.fillStyle = '#0d1b2a'; ctx.fillRect(0, 0, size, size);
        var px = camera.position.x, pz = camera.position.z, mapScale = 2.0;

        for(var x=0; x<size; x+=2){
            for(var y=0; y<size; y+=2){
                var wx = px + (x-halfSize)*mapScale, wz = pz + (y-halfSize)*mapScale;
                var h = getGroundHeight(wx, wz);
                if(h < WATER_LEVEL) ctx.fillStyle = '#2b84b8';
                else if(h < 2) ctx.fillStyle = '#d4b96a';
                else if(h < 8) ctx.fillStyle = '#5fa33a';
                else if(h < 18) ctx.fillStyle = '#5da83d';
                else if(h < 30) ctx.fillStyle = '#918a7e';
                else ctx.fillStyle = '#f0ece8';
                ctx.fillRect(x, y, 2, 2);
            }
        }

        for(var i=0; i<harvestables.length; i++){
            var obj = harvestables[i], dx = (obj.x-px)/mapScale+halfSize, dz = (obj.z-pz)/mapScale+halfSize;
            if(dx < 0 || dx > size || dz < 0 || dz > size) continue;
            if(obj.type === "tree") ctx.fillStyle = '#1a4c1a';
            else if(obj.type === "rock" || obj.type === "boulder") ctx.fillStyle = '#9e9e9e';
            else if(obj.type === "crystal") ctx.fillStyle = '#00ffff';
            else ctx.fillStyle = '#7ac76f';
            ctx.fillRect(dx-1.5, dz-1.5, 3, 3);
        }

        ctx.save(); ctx.translate(halfSize, halfSize); ctx.rotate(-yaw - Math.PI / 2);
        ctx.beginPath(); ctx.moveTo(0, -7); ctx.lineTo(-5, 5); ctx.lineTo(5, 5); ctx.closePath();
        ctx.fillStyle = 'white'; ctx.fill(); ctx.strokeStyle = 'black'; ctx.lineWidth = 1; ctx.stroke();
        ctx.restore();
    },

    update(){
        this.updateClock();
        this.updateSky();
        this.updateMinimap();
    }
};

window.showPopup = function(text){
    var popup = document.getElementById("resource-popup");
    popup.innerHTML = text; popup.classList.add("show");
    clearTimeout(popup._timer);
    popup._timer = setTimeout(function(){ popup.classList.remove("show"); }, 1500);
};
