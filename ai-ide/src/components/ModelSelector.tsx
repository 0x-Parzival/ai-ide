import { useState, useEffect } from 'react';
import { Box, Button } from '@chakra-ui/react';
import { ollamaService, OllamaModel } from '../services/ollama';

interface ModelSelectorProps {
  onModelChange: (model: string) => void;
}

export const ModelSelector = ({ onModelChange }: ModelSelectorProps) => {
  const [models, setModels] = useState<OllamaModel[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const fetchModels = async () => {
      try {
        setIsLoading(true);
        const models = await ollamaService.listModels();
        setModels(models);
      } catch (error) {
        console.error('Error loading models:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchModels();
  }, []);

  const handleModelChange = (model: string) => {
    onModelChange(model);
  };

  return (
    <Box>
      <Box position="relative">
        <select
          onChange={(e) => handleModelChange(e.target.value)}
          className="chakra-select"
          style={{
            padding: '8px',
            borderRadius: '4px',
            border: '1px solid #ced4da',
            maxWidth: '200px',
            fontSize: '0.875rem',
            lineHeight: '1.5715',
            width: '100%',
            appearance: 'none',
            background: 'white',
            cursor: 'pointer',
            outline: 'none',
            boxShadow: '0 0 0 2px rgba(66, 153, 225, 0.2)',
          }}
        >
          <option value="" disabled selected>
            Select a model
          </option>
          {models.map((model) => (
            <option key={model.name} value={model.name}>
              {model.name} ({(model.size / (1024 * 1024)).toFixed(1)} MB)
            </option>
          ))}
        </select>
        
        <Button
          size="sm"
          ml={2}
          colorScheme="blue"
          loading={isLoading}
          onClick={() => ollamaService.pullModel('llama3.1')}
        >
          Pull llama3.1
        </Button>
      </Box>
    </Box>
  );
};
