'use strict';

const chaiHttp = require('chai-http');
const chai = require('chai');
const assert = chai.assert;
const server = require('../server');

chai.use(chaiHttp);

let thread_id;
let reply_id;

suite('Functional Tests', function () {

  // =========================
  // 1. CREATE THREAD
  // =========================
  test('Create a new thread', function (done) {
    chai.request(server)
      .post('/api/threads/general')
      .send({
        text: 'Test thread',
        delete_password: '1234'
      })
      .end((err, res) => {
        assert.equal(res.status, 200);
        assert.property(res.body, '_id');
        thread_id = res.body._id;
        done();
      });
  });

  // =========================
  // 2. GET THREADS
  // =========================
  test('View 10 most recent threads with 3 replies each', function (done) {
    chai.request(server)
      .get('/api/threads/general')
      .end((err, res) => {
        assert.equal(res.status, 200);
        assert.isArray(res.body);
        done();
      });
  });

  // =========================
  // 3. DELETE THREAD WRONG PASSWORD
  // =========================
  test('Delete thread with incorrect password', function (done) {
    chai.request(server)
      .delete('/api/threads/general')
      .send({
        thread_id,
        delete_password: 'wrong'
      })
      .end((err, res) => {
        assert.equal(res.text, 'incorrect password');
        done();
      });
  });

  // =========================
  // 4. REPORT THREAD
  // =========================
  test('Report a thread', function (done) {
    chai.request(server)
      .put('/api/threads/general')
      .send({ thread_id })
      .end((err, res) => {
        assert.equal(res.text, 'reported');
        done();
      });
  });

  // =========================
  // 5. CREATE REPLY
  // =========================
  test('Create a reply', function (done) {
    chai.request(server)
      .post('/api/replies/general')
      .send({
        thread_id,
        text: 'Test reply',
        delete_password: '1234'
      })
      .end((err, res) => {
        assert.equal(res.status, 200);
        assert.property(res.body, '_id');
        reply_id = res.body._id;
        done();
      });
  });

  // =========================
  // 6. GET THREAD WITH REPLIES
  // =========================
  test('View single thread with all replies', function (done) {
    chai.request(server)
      .get('/api/replies/general')
      .query({ thread_id })
      .end((err, res) => {
        assert.equal(res.status, 200);
        assert.property(res.body, 'replies');
        assert.isArray(res.body.replies);
        done();
      });
  });

  // =========================
  // 7. DELETE REPLY WRONG PASSWORD
  // =========================
  test('Delete reply with incorrect password', function (done) {
    chai.request(server)
      .delete('/api/replies/general')
      .send({
        thread_id,
        reply_id,
        delete_password: 'wrong'
      })
      .end((err, res) => {
        assert.equal(res.text, 'incorrect password');
        done();
      });
  });

  // =========================
  // 8. DELETE REPLY CORRECT PASSWORD
  // =========================
  test('Delete reply with correct password', function (done) {
    chai.request(server)
      .delete('/api/replies/general')
      .send({
        thread_id,
        reply_id,
        delete_password: '1234'
      })
      .end((err, res) => {
        assert.equal(res.text, 'success');
        done();
      });
  });

  // =========================
  // 9. REPORT REPLY
  // =========================
  test('Report a reply', function (done) {
    chai.request(server)
      .put('/api/replies/general')
      .send({
        thread_id,
        reply_id
      })
      .end((err, res) => {
        assert.equal(res.text, 'reported');
        done();
      });
  });




  // =========================
  // 10. DELETE THREAD CORRECT PASSWORD
  // =========================
  test('Delete thread with correct password', function (done) {
   chai.request(server)
     .delete('/api/threads/general')
      .send({
        thread_id,
        delete_password: '1234'
     })
     .end((err, res) => {
        assert.equal(res.text, 'success');
        done();
     });
 });
 
}); 