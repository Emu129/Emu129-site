// Aperçu d'un personnage dans la boutique (EMU129-449). Ce film vide charge le dessin du jeu et joue pour lui le rôle de
// GlobalSpriteHandler (Emu129-client) : les dessins appellent GAC pour leurs couleurs et leurs équipements.
// static/js/character-preview.js le commande par ExternalInterface.
var SPRITES = "/client/clips/sprites/";
// Direction du client : suffixe du dessin, et s'il est retourné
var FACES = [["S",1],["R",1],["F",1],["R",-1],["S",-1],["L",1],["B",1],["L",-1]];
var colors = [-1,-1,-1];
var parts = {};
var accessories = [];
var direction = 1;
var tinted = [];
var frames = {};
var loaded = false;
var actor = _root.createEmptyMovieClip("actor",1);
actor._x = 118;
actor._y = 232;
var loader = new MovieClipLoader();
loader.addListener(this);

function tint(entry)
{
   var rgb = entry.part == undefined ? colors[entry.zone - 1] : parts[entry.part];
   var transform = {ra:100,rb:0,ga:100,gb:0,ba:100,bb:0,aa:100,ab:0};
   if(rgb != undefined && rgb >= 0)
   {
      transform = {ra:0,rb:rgb >> 16 & 255,ga:0,gb:rgb >> 8 & 255,ba:0,bb:rgb & 255,aa:100,ab:0};
   }
   new Color(entry.clip).setTransform(transform);
}
function register(entry)
{
   if(entry.clip == undefined)
   {
      return undefined;
   }
   // Un dessin animé redemande ses couleurs à chaque passage
   var i = tinted.length;
   while(i--)
   {
      if(tinted[i].clip._target == undefined || tinted[i].clip == entry.clip)
      {
         tinted.splice(i,1);
      }
   }
   tinted.push(entry);
   tint(entry);
}
function draw()
{
   if(!loaded)
   {
      return undefined;
   }
   var face = FACES[direction];
   tinted = [];
   actor.gfx.anim.removeMovieClip();
   actor._xscale = 390 * face[1];
   actor._yscale = 390;
   actor.gfx.attachMovie("static" + face[0],"anim",10);
}
function onLoadInit(clip)
{
   if(clip == actor.gfx)
   {
      loaded = true;
      draw();
      flash.external.ExternalInterface.call("AlaxarPreview.onShown");
      return undefined;
   }
   clip.gotoAndStop(frames[String(clip)]);
}
function onLoadError(clip)
{
   if(clip == actor.gfx)
   {
      flash.external.ExternalInterface.call("AlaxarPreview.onFailed");
   }
}

// ---------- Appelé par les dessins du jeu ----------
_global.GAC = {};
_global.GAC.applyColor = function(clip, zone)
{
   register({clip:clip,zone:zone});
};
_global.GAC.applyHeadColor = function(clip)
{
   register({clip:clip,part:"head"});
};
_global.GAC.applyBodyColor = function(clip)
{
   register({clip:clip,part:"body"});
};
_global.GAC.applyBottomColor = function(clip)
{
   register({clip:clip,part:"bottom"});
};
_global.GAC.applyAccessory = function(clip, slot, side, hidden, mirrored)
{
   var file = accessories[slot];
   clip.clip.removeMovieClip();
   if(mirrored && FACES[direction][1] == -1)
   {
      clip._x = - clip._x;
   }
   if(hidden != undefined)
   {
      hidden.gotoAndStop(!file ? 1 : 2);
   }
   if(!file)
   {
      return undefined;
   }
   var holder = clip.createEmptyMovieClip("clip",10);
   frames[String(holder)] = side;
   loader.loadClip(SPRITES + "accessories/" + file + ".swf",holder);
};

// ---------- Appelé par la page ----------
/** Le dessin (« 60 »), puis ses équipements séparés par des virgules (« 16/41 »), vides s'il n'en porte pas. */
function show(sprite, worn)
{
   accessories = worn.split(",");
   loaded = false;
   actor.createEmptyMovieClip("gfx",1);
   loader.loadClip(SPRITES + sprite + ".swf",actor.gfx);
}
/** Ses trois couleurs, -1 pour celle du dessin, puis celles de sa tête, de son corps et de son bas pour les équipements polykromes. */
function paint(first, second, third, head, body, bottom)
{
   colors = [first,second,third];
   parts = {head:head,body:body,bottom:bottom};
   var i = 0;
   while(i < tinted.length)
   {
      tint(tinted[i]);
      i++;
   }
}
function face(value)
{
   direction = value;
   draw();
}
flash.external.ExternalInterface.addCallback("show",this,show);
flash.external.ExternalInterface.addCallback("paint",this,paint);
flash.external.ExternalInterface.addCallback("face",this,face);
flash.external.ExternalInterface.call("AlaxarPreview.onReady");
