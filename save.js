window.SaveSystem = {

    KEY: "openworld_save_v2",

    save(data){
        try{
            localStorage.setItem(this.KEY, JSON.stringify(data));
            var el = document.getElementById("save-indicator");
            if(el){
                el.classList.add("show");
                setTimeout(function(){ el.classList.remove("show"); },1500);
            }
        }catch(err){ console.error("Save failed:", err); }
    },

    load(){
        try{
            var raw = localStorage.getItem(this.KEY);
            if(!raw) return null;
            return JSON.parse(raw);
        }catch(err){ console.error("Load failed:", err); return null; }
    },

    clear(){ localStorage.removeItem(this.KEY); }
};

window.GameSave = {

    saveWorld(){
        if(!window.player) return;

        SaveSystem.save({
            player:{
                x: player.position.x,
                y: player.position.y,
                z: player.position.z,
                yaw: window.yaw || 0,
                pitch: window.pitch || 0
            },
            inventorySlots: window.inventorySlots,
            timeOfDay: window.worldTime || 0
        });
    },

    loadWorld(){
        var data = SaveSystem.load();
        if(!data) return null;
        return data;
    }
};

window.addEventListener("beforeunload", function(){
    if(window.GameSave) GameSave.saveWorld();
});

setInterval(function(){
    if(window.GameSave) GameSave.saveWorld();
},30000);
