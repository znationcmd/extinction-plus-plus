// Exact wiki gallery filenames/hash links (not image files).
// https://ark.wiki.gg/wiki/Category:Structure_icons ; both gallery pages.
const links=`
Adobe Ceiling (Primitive Plus)|6df20d
Adobe Ceiling|4c486b
Adobe Dinosaur Gate|2a8cce
Adobe Dinosaur Gateway|461d9e
Adobe Door|dbf4d7
Adobe Doorframe (Primitive Plus)|7d133f
Adobe Doorframe|6849ff
Adobe Double Door|c04685
Adobe Double Doorframe|665ebe
Adobe Fence Foundation|d5fb17
Adobe Fence Support|d839fd
Adobe Foundation (Primitive Plus)|71476d
Adobe Foundation|484d3f
Adobe Hatchframe|38fb64
Adobe Ladder|6c6ec1
Adobe Pillar|17ac16
Adobe Railing|9fbb52
Adobe Ramp|62c18d
Adobe Staircase|47b3a5
Adobe Stairs|8d47af
Adobe Trapdoor|1f2abe
Adobe Triangle Ceiling|3963a8
Adobe Triangle Foundation|9bfc75
Adobe Triangle Roof|e752c6
Adobe Wall (Primitive Plus)|ea7493
Adobe Wall|4a29e5
Adobe Window|b5abcc
Adobe Windowframe (Primitive Plus)|284896
Adobe Windowframe|1d296e
Air Conditioner|ce409e
Apiary (Primitive Plus)|b208b6
APS Mailbox (Primitive Plus)|ce6a8b
Artifact Pedestal|585690
Bee Hive|f19f04
Beer Barrel|770b1f
Behemoth Adobe Dinosaur Gate|e1898f
Behemoth Adobe Dinosaur Gateway|5561da
Behemoth Gate|9c17aa
Behemoth Gateway|4ea159
Behemoth Reinforced Dinosaur Gate|d00224
Behemoth Stone Dinosaur Gateway|cd36e8
Behemoth Tek Dinosaur Gate|8c63bc
Behemoth Tek Dinosaur Gateway|3c961e
Behemoth Tek Gate|283fa8
Behemoth Tek Gateway|b9add0
Bookshelf|8bfa03
Bunk Bed|811b52
Campfire|3eebff
Chemistry Bench|c551a9
Chemistry Table|4b4451
Cloning Chamber|75d0d6
Compost Bin|699937
Cooking Pot|1b1407
Crop Plots|c169d5
Cryofridge|98d569
Crystal Wyvern Queen Flag|21a3a3
Dinopithecus King Flag (Lost Island)|7d742d
Dinosaur Gate|56cce1
Dinosaur Gateway|3792f6
Electrical Cable Intersection|a4a95f
Electrical Generator|f584f1
Electrical Outlet|1f9161
Elevator Track|da6366
Fabricator|3f2fdf
Feeding Trough|ebe4eb
Flag|468231
Flexible Electrical Cable|dcf37b
Giant Adobe Hatchframe|bde250
Giant Adobe Trapdoor|cada82
Giant Metal Hatchframe|4a982c
Giant Metal Trapdoor|4465c4
Giant Reinforced Trapdoor|c59345
Giant Stone Hatchframe|5790c3
Gorilla Flag|dcd6e8
Gravestone|a3b3e4
Greenhouse Ceiling|4c59a3
Greenhouse Door|b868b3
Greenhouse Doorframe|99bbca
Greenhouse Double Door|61a35d
Greenhouse Double Doorframe|cf2fae
Greenhouse Roof|59cf2c
Greenhouse Triangle Ceiling|a50300
Greenhouse Triangle Roof|f03142
Greenhouse Wall|807833
Greenhouse Window|e66ee1
Hide Sleeping Bag|ddc73f
Inclined Electrical Cable|feb6e2
Industrial Cooker|51a158
Industrial Forge|c6dc9c
Industrial Grill|bfcb1a
Industrial Grinder|165a34
Lamppost|af24cc
Large Adobe Wall|aa2cf6
Large Crop Plot|f6ae27
Large Elevator Platform|5feb63
Large Metal Wall|dab456
Large Stone Wall|c1faf4
Large Storage Box|78c115
Large Taxidermy Base|b47313
Large Tek Wall|d565b9
Large Wooden Wall|683ce7
Medium Crop Plot|e3a320
Medium Elevator Platform|f7bdbc
Medium Taxidermy Base|286c5a
Metal Billboard|1e963f
Metal Catwalk|5eac3f
Metal Ceiling|6fefaa
Metal Dinosaur Gate|ce51f3
Metal Dinosaur Gateway|efecbc
Metal Door|9076f5
Metal Doorframe|d38815
Metal Double Door|ea7d06
Metal Double Doorframe|f58826
Metal Fence Foundation|fdf3c1
Metal Fence Support|9928c8
Metal Foundation|a4ae8f
Metal Hatchframe|20080b
Metal Irrigation Pipe - Flexible|78fda1
Metal Irrigation Pipe - Inclined|e5083d
Metal Irrigation Pipe - Intake|d5292a
Metal Irrigation Pipe - Intersection|502012
Metal Irrigation Pipe - Straight|56a4c3
Metal Irrigation Pipe - Tap|76132f
Metal Irrigation Pipe - Vertical|376398
Metal Ladder|72f59a
Metal Ocean Platform|9e447d
Metal Pillar|76ef19
Metal Railing|89f8bf
Metal Ramp|362e9f
Metal Sign|1c8816
Metal Spike Wall|4275ce
Metal Staircase|a23db0
Metal Stairs|a23a56
Metal Trapdoor|5c9be4
Metal Tree Platform|4fb2f5
Metal Triangle Ceiling|3e625f
Metal Triangle Foundation|1fa654
Metal Triangle Roof|f9000b
Metal Wall Sign|d1522e
Metal Wall|81c5fc
Metal Water Reservoir|3c6541
Metal Window|989aa9
Metal Windowframe|180e14
Mortar And Pestle|eabec3
Multi-Panel Flag|91a5d4
Omnidirectional Lamppost|5bdcc2
Painting Canvas|b61594
Preserving Bin|e52320
Pressure Plate|1a3c83
Refining Forge|ced415
Refrigerator|127b75
Reinforced Dinosaur Gate|5ef8b0
Reinforced Double Door|681c61
Reinforced Trapdoor|c477e0
Reinforced Window|c8765f
Reinforced Wooden Door|df66cd
Remote Keypad|834747
Rope Ladder|e85d6c
Simple Bed|e4ae75
Single Panel Flag|b86730
Sloped Adobe Roof|9f15cc
Sloped Adobe Wall Left|d64680
Sloped Adobe Wall Right|cb108a
Sloped Greenhouse Wall Left|664f13
Sloped Greenhouse Wall Right|c71a06
Sloped Metal Roof|8a3eaa
Sloped Metal Wall Left|dc1ca0
Sloped Metal Wall Right|1490d5
Sloped Stone Roof|ce4e4e
Sloped Stone Wall Left|a33802
Sloped Stone Wall Right|f46666
Sloped Tek Roof|2dc5d1
Sloped Tek Wall Left|4d93b0
Sloped Tek Wall Right|a30093
Sloped Thatch Roof|2b62ee
Sloped Thatch Wall Left|48ccfe
Sloped Thatch Wall Right|3c1954
Sloped Wood Wall Left|830d80
Sloped Wood Wall Right|f65a93
Sloped Wooden Roof|59c9a2
Small Crop Plot|83ba79
Small Elevator Platform|1a4fc8
Small Taxidermy Base|19b7e5
Smithy|d71490
Standing Torch|eea5f9
Stone Ceiling|a91be8
Stone Dinosaur Gateway|e93614
Stone Doorframe|37b92a
Stone Double Doorframe|41d29d
Stone Fence Foundation|702281
Stone Fence Support|250627
Stone Fireplace|cdad22
Stone Foundation|2cb072
Stone Hatchframe|6f643b
Stone Irrigation Pipe - Flexible|919c63
Stone Irrigation Pipe - Inclined|7a147b
Stone Irrigation Pipe - Intake|dc39df
Stone Irrigation Pipe - Intersection|85eb3f
Stone Irrigation Pipe - Straight|3f7dfd
Stone Irrigation Pipe - Tap|5aa039
Stone Irrigation Pipe - Vertical|16897e
Stone Pillar|4f2d30
Stone Railing|debbc3
Stone Staircase|c19afe
Stone Stairs|4b20e7
Stone Triangle Ceiling|652007
Stone Triangle Foundation|8e06c7
Stone Triangle Roof|6797a2
Stone Wall|b21ff0
Stone Windowframe|265a89
Storage Box|5de7ea
Straight Electrical Cable|f66478
Tek Bridge|746caf
Tek Catwalk|f20a33
Tek Ceiling|113d0d
Tek Crop Plot|ca5823
Tek Dedicated Storage|7f2819
Tek Dinosaur Gate|1e0dce
Tek Dinosaur Gateway|25e696
Tek Door|cd18f0
Tek Doorframe|88b8f9
Tek Double Door|943141
Tek Double Doorframe|9ec536
Tek Fence Foundation|d2f1ca
Tek Fence Support|4e80a8
Tek Forcefield|9d6eef
Tek Foundation|47dff6
Tek Generator|7004ec
Tek Hatchframe|bcd012
Tek Jump Pad|740ae0
Tek Ladder|d36d83
Tek Light|e9a5ee
Tek Pillar|4216ae
Tek Railing|10b338
Tek Ramp|dbe6ad
Tek Remote Camera|49879d
Tek Replicator|275239
Tek Sensor|b00f9e
Tek Staircase|bed963
Tek Stairs|d640d0
Tek Surveillance Console|b0af35
Tek Teleporter|e90df2
Tek Transmitter|47c886
Tek Trapdoor|c058df
Tek Triangle Ceiling|983932
Tek Triangle Foundation|137eac
Tek Triangle Roof|7c04a2
Tek Trough|a10c47
Tek Turret|f82f52
Tek Wall|d7a49f
Tek Window|ae0136
Tek Windowframe|e52c64
Thatch Ceiling|5ffce4
Thatch Door|7a2e32
Thatch Doorframe|c0debd
Thatch Foundation|c29a2e
Thatch Wall|106b0c
Toilet|5c3382
Train Car|c8f94f
Train Track (Connector)|b58e30
Train Track (Short Level)|420a54
Training Dummy|72e397
Tree Sap Tap|6ba294
Trophy Wall-Mount|be2876
Vacuum Compartment Moonpool|95b23f
Vacuum Compartment|b5f1fe
Vault|d0102e
Vertical Electrical Cable|75d657
Wall Torch|686d28
War Map|d320a2
Wardrums|892278
Water Reservoir (ASA)|afcf7d
Water Reservoir|d4e437
Wodden Scaffold Slopped|a84a59
Wood Ocean Platform|8f1377
Wood Single Track|de7d33
Wood Track 2-Way Merge|ecb674
Wood Track 2-Way Split|b53691
Wood Track 3-Way|fdf924
Wooden Bench|f68755
Wooden Billboard|4cb36b
Wooden Cage|aee80e
Wooden Catwalk|b4aa86
Wooden Ceiling|5fa135
Wooden Chair|97d4f7
Wooden Door|192b54
Wooden Doorframe|7e670c
Wooden Double Door|8c0e53
Wooden Double Doorframe|aa4f0a
Wooden Fence Foundation|ae6883
Wooden Fence Support|442f48
Wooden Foundation|6cc926
Wooden Hanging Sign|6be258
Wooden Hatchframe|cdb11a
Wooden Ladder|29b1e6
Wooden Pillar|e1f2ce
Wooden Railing|f2645e
Wooden Ramp|8a027b
Wooden Sign|677c39
Wooden Spike Wall|b467d8
Wooden Staircase|be3068
Wooden Stairs|5c5b6c
Wooden Table|db79b4
Wooden Trapdoor|4fc045
Wooden Tree Platform|889b8b
Wooden Triangle Ceiling|6c8bde
Wooden Triangle Foundation|122497
Wooden Triangle Roof|bc5b51
Wooden Wall Sign|6b4743
Wooden Wall|e0b74c
Wooden Window|a0a312
Wooden Windowframe|18a213
`.trim().split('\n').map(l=>l.split('|'));
const index=new Map(links.map(([name,hash])=>[name.toLowerCase(),{name,hash}]));
module.exports=function(name){const row=index.get(name.toLowerCase());if(!row)return {};const file=encodeURIComponent(row.name.replace(/ /g,'_')+'.png');return {imageUrl:'https://ark.wiki.gg/images/thumb/'+file+'/120px-'+file+'?'+row.hash,imageSourceUrl:'https://ark.wiki.gg/wiki/File:'+file};};
