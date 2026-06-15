// Array-based inventory for UI layout (0-11 = Backpack, 12-16 = Hotbar)
window.inventorySlots = new Array(17).fill(null);

window.Inventory = {

    selectedSlot: 12, // Start with first hotbar slot selected
    selectedSwapSlot: -1, // For UI swapping

    load(savedInventory){
        if(savedInventory && Array.isArray(savedInventory)){
            // Deep copy loaded array
            for(var i=0; i<savedInventory.length; i++){
                if(i < window.inventorySlots.length){
                    window.inventorySlots[i] = savedInventory[i] ? Object.assign({}, savedInventory[i]) : null;
                }
            }
        }
        this.refresh();
    },

    add(item, amount){
        amount = amount || 1;
        
        // Try to stack first
        for(var i = 0; i < window.inventorySlots.length; i++){
            var slot = window.inventorySlots[i];
            if(slot && slot.name === item){
                slot.count += amount;
                this.refresh();
                this.popup("+" + amount + " " + item);
                if(window.GameSave) GameSave.saveWorld();
                return;
            }
        }

        // Find empty slot (prefer hotbar first? Or backpack? Let's do first empty overall, start at hotbar)
        // Actually standard is first empty in inventory, but we fill hotbar first for gameplay
        for(var i = 12; i < 17; i++){
            if(!window.inventorySlots[i]){
                window.inventorySlots[i] = { name: item, count: amount };
                this.refresh();
                this.popup("+" + amount + " " + item);
                if(window.GameSave) GameSave.saveWorld();
                return;
            }
        }

        for(var i = 0; i < 12; i++){
            if(!window.inventorySlots[i]){
                window.inventorySlots[i] = { name: item, count: amount };
                this.refresh();
                this.popup("+" + amount + " " + item);
                if(window.GameSave) GameSave.saveWorld();
                return;
            }
        }

        this.popup("Inventory Full!");
    },

    remove(item, amount){
        amount = amount || 1;
        if(!this.has(item, amount)) return false;

        var toRemove = amount;
        for(var i = 0; i < window.inventorySlots.length; i++){
            var slot = window.inventorySlots[i];
            if(slot && slot.name === item){
                var take = Math.min(toRemove, slot.count);
                slot.count -= take;
                toRemove -= take;
                if(slot.count <= 0) window.inventorySlots[i] = null;
                if(toRemove <= 0) break;
            }
        }

        this.refresh();
        if(window.GameSave) GameSave.saveWorld();
        return true;
    },

    has(item, amount){
        amount = amount || 1;
        var total = 0;
        for(var i = 0; i < window.inventorySlots.length; i++){
            if(window.inventorySlots[i] && window.inventorySlots[i].name === item){
                total += window.inventorySlots[i].count;
            }
        }
        return total >= amount;
    },

    popup(text){
        var popup = document.getElementById("resource-popup");
        if(!popup) return;
        popup.textContent = text;
        popup.classList.add("show");
        clearTimeout(popup._timer);
        popup._timer = setTimeout(function(){
            popup.classList.remove("show");
        },1500);
    },

    refresh(){
        this.refreshInventory();
        this.refreshHotbar();
        this.selectSlot(this.selectedSlot); // update equipped item
    },

    refreshInventory(){
        var slots = document.querySelectorAll("#inventory-grid .slot");
        var self = this;
        slots.forEach(function(s, i){
            var item = window.inventorySlots[i];
            if(item){
                var icon = getItemIcon(item.name);
                s.innerHTML = "<div>" + icon + "<br><b>" + item.name + "</b><br>x" + item.count + "</div>";
            } else {
                s.innerHTML = "";
            }
            s.classList.toggle("selected-swap", i === self.selectedSwapSlot);
        });
    },

    refreshHotbar(){
        var slots = document.querySelectorAll(".hotbar-slot");
        slots.forEach(function(s, i){
            var item = window.inventorySlots[12 + i]; // Hotbar starts at index 12
            if(item){
                var icon = getItemIcon(item.name);
                s.innerHTML = "<div>" + icon + "<br>x" + item.count + "</div>";
                s.dataset.item = item.name;
            } else {
                s.innerHTML = "";
                s.dataset.item = "";
            }
        });
    },

    selectSlot(index){
        if(index >= 12 && index <= 16){
            this.selectedSlot = index;
        } else {
            return; // only hotbar is selectable for active hand
        }

        var slots = document.querySelectorAll(".hotbar-slot");
        slots.forEach(function(s, i){
            s.classList.toggle("selected", (12 + i) === index);
        });

        var item = window.inventorySlots[index];
        if(item && (item.name === "axe" || item.name === "pickaxe")){
            window.equipItem(item.name);
        } else {
            window.equipItem(null);
        }
    },

    handleSlotClick(index){
        if(this.selectedSwapSlot === -1){
            // Nothing selected, select this if not empty
            if(window.inventorySlots[index]){
                this.selectedSwapSlot = index;
            }
        } else {
            // Swap or move
            if(this.selectedSwapSlot !== index){
                var temp = window.inventorySlots[index];
                window.inventorySlots[index] = window.inventorySlots[this.selectedSwapSlot];
                window.inventorySlots[this.selectedSwapSlot] = temp;
            }
            this.selectedSwapSlot = -1; // Deselect after swap
        }
        this.refresh();
    }
};

function getItemIcon(name){
    var icons = {
        wood: "🪵",
        stone: "🪨",
        fiber: "🌿",
        crystal: "💎",
        stick: "🥢",
        axe: "🪓",
        pickaxe: "⛏️",
        campfire: "🔥"
    };
    return icons[name] || "📦";
}

window.addEventListener("DOMContentLoaded", function(){
    var panel = document.getElementById("inventory-panel");

    document.getElementById("inventory-btn").addEventListener("click", function(){
        panel.classList.toggle("hidden");
        Inventory.selectedSwapSlot = -1; // reset swap on open/close
        Inventory.refresh();
    });

    document.getElementById("close-inventory").addEventListener("click", function(){
        panel.classList.add("hidden");
    });

    // Backpack slot clicks
    document.querySelectorAll("#inventory-grid .slot").forEach(function(slot){
        slot.addEventListener("click", function(){
            var idx = parseInt(slot.dataset.slot);
            if(!isNaN(idx)) Inventory.handleSlotClick(idx);
        });
    });

    // Hotbar slot clicks (swap between hotbar and active hand, or just select)
    document.querySelectorAll(".hotbar-slot").forEach(function(slot){
        slot.addEventListener("click", function(){
            var idx = parseInt(slot.dataset.hslot) + 12;
            if(Inventory.selectedSwapSlot !== -1){
                Inventory.handleSlotClick(idx);
            } else {
                Inventory.selectSlot(idx);
            }
        });
    });
});
