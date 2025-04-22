const ChatMessage = require('../model/chatMessage.model');

// Save a new chat message
const saveMessage = async (req, res) => {
  try {
    const { sender, content } = req.body;

    const newMessage = new ChatMessage({
      sender,
      content,
    });

    await newMessage.save();

    res.status(200).json(newMessage);
  } catch (error) {
    res.status(500).json({ message: 'Error saving message', error });
  }
};

// Get all chat messages
const getMessages = async (req, res) => {
  try {
    const messages = await ChatMessage.find().sort({ timestamp: 1 }); // Sort by timestamp ascending
    res.status(200).json(messages);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching messages', error });
  }
};

const updateMessage = async (req, res) => {
    try {
      const { messageId, newContent } = req.body;
  
      const updatedMessage = await ChatMessage.findByIdAndUpdate(
        messageId,
        { content: newContent, edited: true },
        { new: true }
      );
  
      res.status(200).json(updatedMessage);
    } catch (error) {
      res.status(500).json({ message: 'Error updating message', error });
    }
  };
  

module.exports = { 
    saveMessage, 
    getMessages,
    updateMessage 
};
