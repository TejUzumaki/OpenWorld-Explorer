window.Crafting = {

    recipes: {
        stick: {
            cost: { wood: 3 },
            reward: { stick: 1 }
        },
        axe: {
            cost: { stick: 2, stone: 1 },
            reward: { axe: 1 }
        },
        pickaxe: {
            cost: { stick: 2, stone: 3 },
            reward: { pickaxe: 1 }
        },
        campfire: {
            cost: { wood: 5 },
            reward: { campfire: 1 }
        }
    },

    canCraft(id){
        var recipe = this.recipes[id];
        if(!recipe) return false;
        for(var item in recipe.cost){
            if(!Inventory.has(item, recipe.cost[item])) return false;
        }
        return true;
    },

    craft(id){
        var recipe = this.recipes[id];
        if(!recipe) return;
        if(!this.canCraft(id)){
            Inventory.popup("Not enough resources");
            return;
        }
        for(var item in recipe.cost){
            Inventory.remove(item, recipe.cost[item]);
        }
        for(var item in recipe.reward){
            Inventory.add(item, recipe.reward[item]);
        }
        Inventory.popup("Crafted " + id);
        if(window.GameSave) GameSave.saveWorld();
    }

};

window.addEventListener("DOMContentLoaded", function(){
    document.querySelectorAll(".craft-item").forEach(function(btn){
        btn.addEventListener("click", function(){
            Crafting.craft(btn.dataset.item);
        });
    });
});
