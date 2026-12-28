import {collection,common} from '../../../lib/collection-route';
export const {GET,POST,PATCH,DELETE}=collection('alarms',{...common,x:'number',z:'number',radius:'number',allowed:'strings',autoBan:'boolean',recipientUserId:'string'},{validate(row){if(row.recipientUserId&&!/^\d{15,22}$/.test(row.recipientUserId))throw Error('ID Discord du bénéficiaire invalide');}});
