import { authHeaders, handleUnauthorized } from "./ticketService";
import { getToken, logout } from './authService';
const BASE_URL = 'http://localhost:8080/api/message';
const TOKEN_KEY = 'helpdesk_token';

export async function GetMessages(ticketid) {
    const response = await fetch(
        `${BASE_URL}/getmessages?ticketId=${ticketid}`,
        {headers: authHeaders()}
    );
    handleUnauthorized(response);
    if(!response.ok)throw new Error('Failed to fetch the Messages');
    return await response.json();
}

export async function SendMessage(Messages,Userid ,Ticketid,files) {
     const token = getToken();
    const formdata = new FormData();
    formdata.append("message",Messages);
    if(files && files.length>0){
        for(let i=0;i<files.length;i++){
            formdata.append("files",files[i]);
    }
}
    const response = await fetch(
        `${BASE_URL}/messagepost?ticketId=${Ticketid}&senderId=${Userid}`,
        {headers: {
    'Authorization': `Bearer ${token}`
},
        method: 'POST',
        body: formdata,
        }
    );
    handleUnauthorized(response);
    if(!response.ok)throw new Error('Failed to fetch the Messages');
    return await response.json();
    

}