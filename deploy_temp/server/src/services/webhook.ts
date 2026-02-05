import axios from 'axios';

export const triggerWebhook = async (event: string, data: any) => {
    const webhookUrl = process.env.N8N_WEBHOOK_URL;

    if (!webhookUrl) {
        console.log(`[Webhook] No URL configured for event: ${event}. Skipping.`);
        return;
    }

    try {
        console.log(`[Webhook] Triggering ${event} to ${webhookUrl}`);
        await axios.post(webhookUrl, {
            event,
            timestamp: new Date().toISOString(),
            payload: data
        });
    } catch (error) {
        console.error(`[Webhook] Failed for ${event}:`, error instanceof Error ? error.message : error);
    }
};
