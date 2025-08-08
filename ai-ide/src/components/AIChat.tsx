import { useState, useEffect } from 'react';
import { Box, VStack, HStack, Text, Input, Button } from '@chakra-ui/react';
import { ollamaService } from '../services/ollama';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  isStreaming?: boolean;
}

interface AIChatProps {
  model: string;
}

export const AIChat = ({ model }: AIChatProps) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const sendMessage = async () => {
    if (!input.trim()) return;

    const newMessage: Message = { role: 'user', content: input };
    setMessages([...messages, newMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const generator = ollamaService.generateResponse(model, input, {
        temperature: 0.7,
        top_p: 0.95,
        repetition_penalty: 1.1,
      });

      const assistantMessage: Message = {
        role: 'assistant',
        content: '',
        isStreaming: true,
      };
      setMessages(prev => [...prev, assistantMessage]);

      for await (const chunk of generator) {
        setMessages(prev => {
          const newMessages = [...prev];
          const lastMessage = newMessages[newMessages.length - 1];
          if (lastMessage.role === 'assistant' && lastMessage.isStreaming) {
            newMessages[newMessages.length - 1] = {
              ...lastMessage,
              content: lastMessage.content + chunk,
            };
          }
          return newMessages;
        });
      }

      setMessages(prev => {
        const newMessages = [...prev];
        const lastMessage = newMessages[newMessages.length - 1];
        if (lastMessage.role === 'assistant' && lastMessage.isStreaming) {
          newMessages[newMessages.length - 1] = {
            ...lastMessage,
            isStreaming: false,
          };
        }
        return newMessages;
      });
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Box border="1px" borderColor="gray.200" borderRadius="md" h="60vh">
      <VStack h="full" overflowY="auto" p={4}>
        {messages.map((message, index) => (
          <HStack
            key={index}
            justify={message.role === 'user' ? 'flex-end' : 'flex-start'}
            w="full"
          >
            <Box
              maxW="70%"
              p={3}
              borderRadius="lg"
              bg={message.role === 'user' ? 'blue.500' : 'gray.100'}
              color={message.role === 'user' ? 'white' : 'black'}
            >
              <Text>{message.content}</Text>
              {message.isStreaming && (
                <Text fontSize="xs" color="gray.500">
                  Typing...
                </Text>
              )}
            </Box>
          </HStack>
        ))}
      </VStack>
      <HStack p={4}>
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type your message..."
          flex={1}
          disabled={isLoading}
        />
        <Button
          colorScheme="blue"
          onClick={sendMessage}
          loading={isLoading}
          disabled={isLoading || !input.trim()}
        >
          Send
        </Button>
      </HStack>
    </Box>
  );
};
