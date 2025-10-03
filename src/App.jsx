import { useState } from 'react'
import { Button, Modal } from 'antd'
import { PlayCircleOutlined } from '@ant-design/icons'
import MatchGame from './MatchGame'
import './App.css'

function App() {
  const [isModalOpen, setIsModalOpen] = useState(false)

  const showModal = () => {
    setIsModalOpen(true)
  }

  const handleCancel = () => {
    setIsModalOpen(false)
  }

  return (
    <div className="app-container">
      <div className="home-content">
        <h1 className="home-title">🎮 欢迎来到消消乐</h1>
        <p className="home-description">点击下方按钮开始游戏，消除三个或更多相同的水果即可得分！</p>
        <Button 
          type="primary" 
          size="large" 
          icon={<PlayCircleOutlined />}
          onClick={showModal}
          className="start-button"
        >
          开始游戏
        </Button>
      </div>

      <Modal
        title={null}
        open={isModalOpen}
        onCancel={handleCancel}
        footer={null}
        width="100%"
        style={{ top: 0, maxWidth: '100%', paddingBottom: 0 }}
        styles={{
          body: { height: '100dvh', padding: 0 },
          content: { borderRadius: 0, padding: 0, boxShadow: 'none', background: 'transparent' }
        }}
        rootClassName="fullscreen-modal"
        destroyOnHidden
      >
        <MatchGame />
      </Modal>
    </div>
  )
}

export default App
