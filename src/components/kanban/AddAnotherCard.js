import React, { useContext, useRef, useState } from 'react';
import AppContext, { KanbanContext } from '../../context/Context';
import { Button, Form, Input, Row, Col } from 'reactstrap';
import { API_URL, GCP_API_URL, localIp } from '../../config';
import SockJsClient from 'react-stomp';

const AddAnotherCard = ({ kanbanColumnItem, setShowForm, websocket }) => {
  const {
    kanbanColumnsDispatch,
    kanbanTaskCards,
    kanbanTaskCardsDispatch,
    $websocket,
    fetchInsertHistory
  } = useContext(KanbanContext);

  const [cardHeaderTitle, setCardHeaderTitle] = useState('');
  let $webSocket2 = useRef(null);

  const { projectNo, projectTitle, members } = useContext(AppContext);

  const handleAddCard = async value => {
    const json = {
      taskName: value,
      taskContents: value,
      taskListNo: kanbanColumnItem.taskListNo,
      taskOrder: kanbanColumnItem.taskVoList.length,
      taskWriter: window.sessionStorage.getItem('authUserName')
    };

    const response = await fetch(`/haru/api/task/add`, {
      method: 'post',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json'
      },
      body: JSON.stringify(json)
    });

    if (!response.ok) {
      throw new Error(`${response.status} ${response.statusText}`);
    }

    const jsonResult = await response.json();

    if (jsonResult.result != 'success') {
      throw new Error(`${jsonResult.result} ${jsonResult.message}`);
    }

    // 변수명을 newTask 혹은 taskItem으로 바꾸는 것을 추천합니다.
    const newTask = {
      taskNo: jsonResult.data,
      taskName: value,
      taskContents: value,
      taskListNo: kanbanColumnItem.taskListNo,
      taskOrder: kanbanColumnItem.taskVoList.length,
      taskWriter: window.sessionStorage.getItem('authUserName'),
      taskLabel: '#777777'
      // 내부에서 자기 자신을 참조하던 taskVoList: taskVoList 라인은 삭제하세요.
    };

   // 아래Dispatch 부분들도 수정한 변수명으로 매칭해줍니다.
    kanbanTaskCardsDispatch({
      type: 'ADD',
      payload: newTask,
      id: newTask.taskNo,
      isCard: true
    });

    kanbanColumnsDispatch({
      type: 'EDIT',
      payload: { ...kanbanColumnItem, taskVoList: [...kanbanColumnItem.taskVoList, newTask] },
      id: kanbanColumnItem.taskListNo
    });

    const kanbanboardSocketData = {
      taskVoList: newTask, // 소켓 데이터 전송 시에도 수정된 이름 사용
      kanbanColumnItem: kanbanColumnItem,
      // ... 이하 동일
    };

    $webSocket2.current.sendMessage('/app/task/add', JSON.stringify(kanbanboardSocketData));

    const clientRef = $websocket;
    fetchInsertHistory(
      window.sessionStorage.getItem('authUserNo'),
      window.sessionStorage.getItem('authUserName'),
      members,
      'taskInsert',
      value,
      projectNo,
      clientRef
    );
  };

  const socketCallback = e => {
    console.log('sdsas' + e);
  };

  const handleSubmit = e => {
    e.preventDefault();
    handleAddCard(cardHeaderTitle);
    setShowForm(true);
    setCardHeaderTitle('');
  };
  // 조진석 테스트
  return (
    <div className="p-3 border bg-white rounded-soft transition-none mt-3">
      <SockJsClient
        url={`${API_URL}/haru/socket`}
        topics={[`/topic/kanban/task/add/${window.sessionStorage.getItem('authUserNo')}/${projectNo}`]}
        onMessage={socketData => {
          socketCallback(socketData);
        }}
        ref={$webSocket2}
      />

      <Form onSubmit={e => handleSubmit(e)}>
        <Input
          type="textarea"
          placeholder="Enter a title for this card..."
          className="mb-2 add-card"
          value={cardHeaderTitle}
          autoFocus
          onChange={({ target }) => {
            setCardHeaderTitle(target.value);
          }}
        />
        <Row form className="mt-2">
          <Col>
            <Button color="primary" size="sm" block type="submit">
              Add
            </Button>
          </Col>
          <Col>
            <Button
              color="outline-secondary"
              size="sm"
              block
              className="border-400"
              onClick={() => {
                setShowForm(false);
                setCardHeaderTitle('');
              }}
            >
              Cancel
            </Button>
          </Col>
        </Row>
      </Form>
    </div>
  );
};

export default AddAnotherCard;
