// API endpoint for AI image transformation
// This endpoint uses Claude's vision capabilities to analyze and describe images

export default async function handler(req, res) {
    // Set CORS headers
    res.setHeader('Access-Control-Allow-Credentials', true);
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
    res.setHeader(
        'Access-Control-Allow-Headers',
        'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
    );

    // Handle OPTIONS request
    if (req.method === 'OPTIONS') {
        res.status(200).end();
        return;
    }

    // Only allow POST requests
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    try {
        const { image, prompt } = req.body;

        // Validate input
        if (!image || typeof image !== 'string') {
            return res.status(400).json({ error: 'Invalid image data' });
        }

        if (!prompt || typeof prompt !== 'string') {
            return res.status(400).json({ error: 'Prompt is required' });
        }

        // Check if API key is configured
        const apiKey = process.env.ANTHROPIC_API_KEY;
        if (!apiKey) {
            console.error('ANTHROPIC_API_KEY not configured');
            return res.status(500).json({ 
                error: 'API key not configured',
                message: 'Please set ANTHROPIC_API_KEY environment variable'
            });
        }

        // Extract base64 data from data URL
        let base64Image = image;
        let mediaType = 'image/jpeg';

        if (image.startsWith('data:')) {
            const matches = image.match(/^data:([^;]+);base64,(.+)$/);
            if (!matches) {
                return res.status(400).json({ error: 'Invalid image format' });
            }
            mediaType = matches[1];
            base64Image = matches[2];
        }

        // Import Anthropic SDK
        const Anthropic = require('@anthropic-ai/sdk');
        const anthropic = new Anthropic({
            apiKey: apiKey,
        });

        // Create message with vision
        const message = await anthropic.messages.create({
            model: 'claude-sonnet-4-20250514',
            max_tokens: 1024,
            messages: [
                {
                    role: 'user',
                    content: [
                        {
                            type: 'image',
                            source: {
                                type: 'base64',
                                media_type: mediaType,
                                data: base64Image,
                            },
                        },
                        {
                            type: 'text',
                            text: `Analyze this photo and ${prompt}. Provide a detailed, creative description of how the image would look with this transformation applied. Be specific and vivid in your description.`
                        }
                    ],
                },
            ],
        });

        // Extract text response
        const description = message.content[0].text;

        return res.status(200).json({
            success: true,
            description: description,
            prompt: prompt
        });

    } catch (error) {
        console.error('API Error:', error);

        // Handle specific error types
        if (error.status === 401) {
            return res.status(401).json({ 
                error: 'Invalid API key',
                message: 'Please check your ANTHROPIC_API_KEY configuration'
            });
        }

        if (error.status === 429) {
            return res.status(429).json({ 
                error: 'Rate limit exceeded',
                message: 'Too many requests. Please try again later.'
            });
        }

        if (error.status === 400) {
            return res.status(400).json({ 
                error: 'Invalid request',
                message: error.message || 'The image or prompt format is invalid'
            });
        }

        return res.status(500).json({ 
            error: 'Internal server error',
            message: error.message || 'An unexpected error occurred'
        });
    }
}
