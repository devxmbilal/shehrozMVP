import axios from 'axios';

const N8N_WEBHOOK_URL = process.env.N8N_WEBHOOK_URL;

export const triggerWebhook = async (event: string, data: any) => {
    if (!N8N_WEBHOOK_URL) {
        console.log(`Webhook skipped: N8N_WEBHOOK_URL not set for event ${event}`);
        return;
    }

    try {
        console.log(`Triggering webhook for event: ${event}`);
        await axios.post(N8N_WEBHOOK_URL, {
            event,
            timestamp: new Date(),
            payload: data
        });
    } catch (error) {
        console.error(`Webhook failed for event ${event}:`, error);
    }
};
