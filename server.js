const express = require('express');
const cors = require('cors');
const { Client } = require('@notionhq/client');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Initialize Notion client
const notion = new Client({
  auth: process.env.NOTION_TOKEN,
});

// API key middleware for security
const authenticateRequest = (req, res, next) => {
  const apiKey = req.headers['x-api-key'];
  if (!apiKey || apiKey !== process.env.API_KEY) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
};

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// MCP endpoints
app.post('/mcp/notion/search', authenticateRequest, async (req, res) => {
  try {
    const { query, filter, sort, page_size = 10 } = req.body;
    
    const response = await notion.search({
      query,
      filter,
      sort,
      page_size,
    });
    
    res.json({
      success: true,
      data: response.results,
      next_cursor: response.next_cursor,
      has_more: response.has_more
    });
  } catch (error) {
    console.error('Notion search error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

app.post('/mcp/notion/pages/:pageId', authenticateRequest, async (req, res) => {
  try {
    const { pageId } = req.params;
    const response = await notion.pages.retrieve({ page_id: pageId });
    
    res.json({
      success: true,
      data: response
    });
  } catch (error) {
    console.error('Notion page retrieve error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

app.post('/mcp/notion/blocks/:blockId', authenticateRequest, async (req, res) => {
  try {
    const { blockId } = req.params;
    const { page_size = 100, start_cursor } = req.body;
    
    const response = await notion.blocks.children.list({
      block_id: blockId,
      page_size,
      start_cursor
    });
    
    res.json({
      success: true,
      data: response.results,
      next_cursor: response.next_cursor,
      has_more: response.has_more
    });
  } catch (error) {
    console.error('Notion blocks error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

app.post('/mcp/notion/databases/:databaseId', authenticateRequest, async (req, res) => {
  try {
    const { databaseId } = req.params;
    const { filter, sorts, page_size = 100, start_cursor } = req.body;
    
    const response = await notion.databases.query({
      database_id: databaseId,
      filter,
      sorts,
      page_size,
      start_cursor
    });
    
    res.json({
      success: true,
      data: response.results,
      next_cursor: response.next_cursor,
      has_more: response.has_more
    });
  } catch (error) {
    console.error('Notion database query error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

app.post('/mcp/notion/create', authenticateRequest, async (req, res) => {
  try {
    const { parent, properties, children } = req.body;
    
    const response = await notion.pages.create({
      parent,
      properties,
      children
    });
    
    res.json({
      success: true,
      data: response
    });
  } catch (error) {
    console.error('Notion create error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

app.put('/mcp/notion/pages/:pageId', authenticateRequest, async (req, res) => {
  try {
    const { pageId } = req.params;
    const { properties } = req.body;
    
    const response = await notion.pages.update({
      page_id: pageId,
      properties
    });
    
    res.json({
      success: true,
      data: response
    });
  } catch (error) {
    console.error('Notion update error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Error handling middleware
app.use((error, req, res, next) => {
  console.error('Server error:', error);
  res.status(500).json({
    success: false,
    error: 'Internal server error'
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    error: 'Endpoint not found'
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`Notion MCP Server running on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
});

module.exports = app;
