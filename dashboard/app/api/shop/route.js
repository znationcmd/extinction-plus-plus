import {collection,common} from '../../../lib/collection-route';
import multigame from '../../../lib/multigame.cjs';
export const {GET,POST,PATCH,DELETE}=collection('shop',{...common,price:'integer',cmdPricePending:'boolean',vehicleLifetimeHours:'integer',vehicleRestockSeconds:'integer',vehicleRespawn:'boolean',category:'string',type:'string',blueprint:'string',server:'string',map:'string',hidden:'boolean',deliveryMode:'string',className:'string',quantity:'integer',kitItems:'string'},{guildShop:true,validate:multigame.shop});


